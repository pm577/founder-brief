// The librarian: we don't build things for the team, we point them to who
// already did. For each task on this week's list it finds (1) a GitHub repo of
// someone who has built something like it, (2) how Anthropic and OpenAI write
// about the same problem, and turns that into a short "how it's relevant +
// suggestion" item.
//
// Each item behaves like a pull request against the task: it is Open until the
// founder says "I'll use it" (merged) or "Won't use" (closed). That answer is
// the learning signal: it moves the topic weight, the change is listed in the
// next issue, and Rewind restores the exact weight it changed.
//
// Estimates are Beta(1,1) posteriors over the founder's own history, so the
// UI can say "likely 67%, from 4 answers" instead of a made-up number.
import { z } from "zod";
import { ask } from "./claude";
import { exa } from "./exa";
import { clamp, domainOf, TOPICS, type Item, type ProfileEvent } from "./profile";
import type { Task, TaskFounder } from "./tasks";
import { route, suggest, topicsIn, type Suggestion } from "./team";

export type Ref = { title: string; url: string; domain: string; text: string };
export type Estimate = { p: number; n: number; basis: string };
export type ShelfStatus = "open" | "used" | "skipped";
export type ShelfItem = {
  id: string; no: number; at: string;
  taskId: string; task: string; due: string | null;
  topic: string; topicLabel: string;
  repo: Ref | null; repoIsGithub: boolean;
  anthropic: Ref | null; openai: Ref | null;
  relevance: string; suggestion: string; lens: string;
  assignee: Suggestion;
  status: ShelfStatus; decidedAt?: string;
  changed?: { topic: string; before: number; after: number } | null; // what the decision changed, for Rewind
  routeId?: string; // set once sent to a teammate through the delegation layer
};
export type LibFounder = TaskFounder & { shelf?: ShelfItem[]; shelfNo?: number };

const MAX = 4, STEP = 0.05;
const GH = ["github.com"];
const ANT = ["anthropic.com", "docs.anthropic.com", "docs.claude.com", "claude.com"];
const OAI = ["openai.com", "platform.openai.com", "cookbook.openai.com", "developers.openai.com"];

// A week for the demo team (founder is the CEO; CFO, GTM lead and CTO).
export function sampleWeek(now = new Date()): Task[] {
  const d = (n: number) => new Date(now.getTime() + n * 864e5).toISOString();
  return [
    { id: "lib-investor-update", title: "Investor update prep: monthly metrics email", due: d(2), source: "sample" },
    { id: "lib-pricing-page", title: "Rework pricing page and packaging for mid-market", due: d(3), source: "sample" },
    { id: "lib-support-agent", title: "Set up an AI agent to triage inbound support tickets", due: d(4), source: "sample" },
    { id: "lib-outbound", title: "Launch outbound sequence to HR leaders at 50-200 person companies", due: d(5), source: "sample" },
  ];
}

const repoUrl = (u: string) => /^https:\/\/github\.com\/[^/]+\/[^/#?]+/.test(u);
const toRef = (r: { title?: string | null; url: string; highlights?: string[] }): Ref => ({
  title: r.title ?? r.url, url: r.url, domain: domainOf(r.url),
  text: (r.highlights ?? []).join(" ").replace(/\s+/g, " ").trim().slice(0, 700),
});

function topicOf(f: LibFounder, task: string) {
  const k = topicsIn(task)[0];
  const t = k && f.profile.topics.find((x) => x.id === k);
  return t ? { id: t.id, label: t.label } : k ? { id: k, label: TOPICS[k][0] } : { id: "general", label: "This week" };
}

async function one(q: string, includeDomains: string[], objective: string, since?: string) {
  const r = await exa().search(q, { objective, numResults: 5, includeDomains, startPublishedDate: since, contents: { highlights: true } });
  return r.results.filter((x) => x.url.startsWith("https://")) as { title?: string | null; url: string; highlights?: string[] }[];
}

const Notes = z.object({ items: z.array(z.object({ i: z.number().int(), relevance: z.string(), suggestion: z.string(), lens: z.string() })) });

// Beta(1,1) posterior mean of a yes/no history.
const beta = (yes: number, n: number): Estimate => ({ p: Math.round(((yes + 1) / (n + 2)) * 100) / 100, n, basis: "" });

// "If you pick this": how likely the founder is to use it, and how likely the
// suggested teammate is to say yes, both from what has actually happened.
export function estimates(f: LibFounder, it: ShelfItem) {
  const decided = (f.shelf ?? []).filter((x) => x.status !== "open" && x.id !== it.id);
  const same = decided.filter((x) => x.topic === it.topic);
  const pool = same.length >= 2 ? same : decided;
  const use = beta(pool.filter((x) => x.status === "used").length, pool.length);
  use.basis = pool.length ? `${pool.length} earlier answer${pool.length > 1 ? "s" : ""}${pool === same ? ` on ${it.topicLabel.toLowerCase()}` : ""}` : "no answers yet, so 50/50";
  let reply: Estimate | null = null;
  if (it.assignee) {
    const ans = (f.routes ?? []).filter((r) => r.to === it.assignee!.to && r.answer);
    reply = beta(ans.filter((r) => r.answer === "yes").length, ans.length);
    reply.basis = ans.length ? `${it.assignee.name.split(" ")[0]} answered ${ans.length} earlier hand-off${ans.length > 1 ? "s" : ""}` : `no replies from ${it.assignee.name.split(" ")[0]} yet, so 50/50`;
  }
  return { use, reply };
}

export async function buildShelf(f: LibFounder, opts: { sample?: boolean } = {}) {
  let tasks = f.tasks ?? [];
  if (opts.sample || !tasks.length) tasks = sampleWeek();
  tasks = tasks.slice(0, MAX);
  const p = f.profile, notes: string[] = [];
  const since = new Date(Date.now() - 2 * 365 * 864e5).toISOString().slice(0, 10);
  const found = await Promise.all(tasks.map(async (t) => {
    const [gh, an, oa] = await Promise.allSettled([
      one(`open source GitHub repository that already does this: ${t.title}`, GH,
        `A GitHub repository someone has built that a ${p.stage} ${p.sector} team could reuse or learn from for: "${t.title}". Prefer maintained repos with a README.`),
      one(`how Anthropic approaches: ${t.title}`, ANT, `Anthropic or Claude documentation, guide or engineering post relevant to: "${t.title}".`, since),
      one(`how OpenAI approaches: ${t.title}`, OAI, `OpenAI documentation, cookbook or post relevant to: "${t.title}".`, since),
    ]);
    const pick = (r: PromiseSettledResult<Awaited<ReturnType<typeof one>>>, label: string) => {
      if (r.status === "rejected") { notes.push(`${t.title.slice(0, 40)}: ${label} search failed`); return [] as Awaited<ReturnType<typeof one>>; }
      return r.value;
    };
    const ghs = pick(gh, "GitHub"), repoHit = ghs.find((x) => repoUrl(x.url));
    const repo = repoHit ?? ghs[0] ?? null;
    return { t, repo: repo ? toRef(repo) : null, repoIsGithub: !!repoHit, anthropic: pick(an, "Anthropic")[0], openai: pick(oa, "OpenAI")[0] };
  }));

  const no = (f.shelfNo ?? 0) + 1;
  const items: ShelfItem[] = found.map((x, i) => {
    const tp = topicOf(f, x.t.title);
    return {
      id: `s${no}-${i}`, no: (f.shelf?.length ?? 0) + i + 1, at: new Date().toISOString(),
      taskId: x.t.id, task: x.t.title, due: x.t.due, topic: tp.id, topicLabel: tp.label,
      repo: x.repo, repoIsGithub: x.repoIsGithub,
      anthropic: x.anthropic ? toRef(x.anthropic) : null, openai: x.openai ? toRef(x.openai) : null,
      relevance: "", suggestion: "", lens: "", assignee: null, status: "open",
    };
  });

  try {
    const out = await ask(Notes,
      `You are a librarian for a ${p.stage} founder building ${p.sector}. You never build things; you point to what already exists.\n` +
      `For each task below you get a found source (often a GitHub repo) and excerpts from Anthropic and OpenAI material.\n` +
      `Write, using only the excerpts:\n- relevance: one sentence (max 25 words) on how the source is relevant to this week's task.\n` +
      `- suggestion: one concrete next step (max 30 words) the team could take with it this week. It is only a suggestion.\n` +
      `- lens: one or two sentences (max 40 words) contrasting how the Anthropic and the OpenAI material approach the problem. If one side has no excerpt, say so plainly.\n\n` +
      items.map((it, i) => `[${i}] Task: ${it.task}\nSource: ${it.repo ? `${it.repo.title} (${it.repo.url})\n${it.repo.text}` : "none found"}\n` +
        `Anthropic: ${it.anthropic ? `${it.anthropic.title}\n${it.anthropic.text}` : "none found"}\nOpenAI: ${it.openai ? `${it.openai.title}\n${it.openai.text}` : "none found"}`).join("\n\n"));
    out?.items.forEach((o) => { const it = items[o.i]; if (it) { it.relevance = o.relevance.slice(0, 300); it.suggestion = o.suggestion.slice(0, 300); it.lens = o.lens.slice(0, 400); } });
  } catch (e) { console.error("librarian notes failed", e); }
  for (const it of items) {
    if (!it.relevance) it.relevance = it.repo ? `${it.repo.title} covers the same ground as “${it.task}”.` : "Nothing close enough was found for this task.";
    if (!it.suggestion) it.suggestion = it.repo ? "Skim the README and decide whether to reuse it or copy its approach." : "Keep the task as planned.";
    if (!it.lens) it.lens = [it.anthropic && "Anthropic has material on this", it.openai && "OpenAI has material on this"].filter(Boolean).join("; ") || "Neither lab has published on this directly.";
    it.assignee = suggest(f, { title: it.repo?.title ?? it.task, url: it.repo?.url ?? "", domain: it.repo?.domain ?? "", date: null, text: "", take: it.suggestion, topic: it.topic, topicLabel: it.topicLabel, preferred: false, task: it.task } as Item & { task: string });
  }
  f.shelf = [...(f.shelf ?? []), ...items];
  f.shelfNo = no;
  return notes;
}

const find = (f: LibFounder, id: string) => {
  const it = f.shelf?.find((x) => x.id === id);
  if (!it) throw new Error("unknown suggestion");
  return it;
};

// "I'll use it" / "Won't use": the learning signal. Moves the topic weight by
// STEP when the topic is in the profile, and records the exact change.
export function decide(f: LibFounder, id: string, pick: "use" | "skip") {
  const it = find(f, id);
  if (it.status !== "open") throw new Error("already decided: rewind it first");
  it.status = pick === "use" ? "used" : "skipped"; it.decidedAt = new Date().toISOString();
  const t = f.profile.topics.find((x) => x.id === it.topic);
  const ev: ProfileEvent = { field: `Librarian: ${it.topicLabel}`, before: "", after: pick === "use" ? "will use" : "won't use", why: `You said you ${pick === "use" ? "will use" : "won't use"} “${(it.repo?.title ?? it.task).slice(0, 60)}” for “${it.task.slice(0, 60)}”`, topic: it.topic, source: "rule" };
  const events = [ev];
  it.changed = null;
  if (t) {
    const before = t.weight; t.weight = clamp(t.weight + (pick === "use" ? STEP : -STEP));
    it.changed = { topic: t.id, before, after: t.weight };
    events.push({ field: `${t.label} weight`, before: String(before), after: String(t.weight), why: `${pick === "use" ? "Used" : "Skipped"} a librarian suggestion on ${t.label.toLowerCase()}`, topic: t.id, source: "rule" });
  }
  f.pendingContext = [...(f.pendingContext ?? []), ...events];
  return it;
}

// Rewind: reopen the suggestion and put back the weight it changed.
export function rewind(f: LibFounder, id: string) {
  const it = find(f, id);
  if (it.status === "open") return it;
  const was = it.status;
  const t = it.changed && f.profile.topics.find((x) => x.id === it.changed!.topic);
  if (t && it.changed) t.weight = it.changed.before;
  f.pendingContext = [...(f.pendingContext ?? []), { field: `Librarian: ${it.topicLabel}`, before: was === "used" ? "will use" : "won't use", after: "rewound", why: `You rewound your answer on “${it.task.slice(0, 60)}”${t ? `, so ${t.label.toLowerCase()} is back at ${t.weight}` : ""}`, topic: it.topic, source: "rule" }];
  it.status = "open"; it.changed = null; delete it.decidedAt;
  return it;
}

// Hand the suggestion to the teammate through the delegation layer (email,
// podcasts, "is this yours?" answer), so layer 3 can turn it into an MVP.
export async function send(f: LibFounder, id: string, to?: string) {
  const it = find(f, id);
  if (it.routeId) throw new Error("already sent");
  const item = { title: it.repo?.title ?? it.task, url: it.repo?.url ?? "", domain: it.repo?.domain ?? "", date: null, text: it.relevance,
    take: `${it.relevance} Suggestion: ${it.suggestion}`, topic: it.topic, topicLabel: it.topicLabel, preferred: false, task: it.task };
  const r = await route(f, [{ id: `lib-${it.id}`, issue: 0, idx: it.no, item, to: to ?? it.assignee?.to }]);
  if (!r.routes.length) throw new Error(f.team?.length ? "no teammate fits this one" : "add your team first");
  it.routeId = r.routes[0].id;
  return r.routes[0];
}

export const shelfView = (f: LibFounder) => ({
  items: [...(f.shelf ?? [])].reverse().map((it) => ({ ...it, estimate: estimates(f, it) })),
  team: (f.team ?? []).map((m) => ({ id: m.id, name: m.name, role: m.role })),
  learned: { used: (f.shelf ?? []).filter((x) => x.status === "used").length, skipped: (f.shelf ?? []).filter((x) => x.status === "skipped").length },
});
