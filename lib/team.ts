import { basisLine } from "./basis";
// Delegation: the founder swipes an item down, the app picks the teammate it
// belongs to, emails it to them with related podcast episodes, and learns who
// owns which topic. Routing is deterministic so every pick has a stated reason.
//
// Team state is kept on the founder record (extra JSON fields), so neither the
// Profile type nor the store had to change. Profile changes from routing go
// into f.pendingContext and head the next issue's "what changed and why" list.
import { Resend } from "resend";
import { exa } from "./exa";
import { KEYWORDS } from "./integrations/calendar";
import { toOutbox } from "./integrations/outbox";
import { postRoute } from "./slackRoute";
import { clamp, domainOf, TOPICS, type Founder, type Item, type ProfileEvent, type TopicKey } from "./profile";

export type Footprint = { url: string; title: string; note: string };
export type Teammate = {
  id: string; name: string; role: string; email: string | null; url: string | null;
  topics: TopicKey[];      // newsletter topics this person covers
  focus: string[];         // short keywords, from role and public footprint
  footprint: Footprint[];  // where the focus came from (Exa), shown in the UI
  sample?: boolean;
};
export type Pod = { title: string; url: string; domain: string; date: string | null };
export type Route = {
  id: string; issue: number; idx: number; title: string; url: string; take: string;
  topic: string; topicLabel: string; to: string; why: string; at: string;
  podcasts: Pod[]; delivery: string; answer?: "yes" | "no";
  task?: string; // the founder's task this item was found for, when it came from the task deck
};
export type Routable = Item & { task?: string };
export type Suggestion = { to: string; name: string; score: number; why: string } | null;
export type TeamFounder = Founder & { team?: Teammate[]; routes?: Route[] };

export const OWNER_AFTER = 2;       // routes on one topic to one person before they own it
export const OWNER_SHIFT = -0.15;   // founder's own weight on a topic once someone owns it
export const PODCAST_HOSTS = ["podcasts.apple.com", "open.spotify.com", "overcast.fm", "pca.st", "podbean.com", "buzzsprout.com", "simplecast.com", "transistor.fm", "libsyn.com", "lennysnewsletter.com", "a16z.com", "20vc.com"];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "mate";
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? []);

// Fictional team for the demo: the founder is the CEO (and the evaluator in
// the pitch); CFO, go-to-market lead and CTO. example.com never receives mail.
export const SAMPLE_TEAM: Teammate[] = [
  { id: "sara", name: "Sara Lind", role: "CFO", email: "sara@example.com", url: null, topics: ["ops", "fundraising", "ai_fin"], focus: ["runway", "board reporting", "investor updates", "metrics", "burn"], footprint: [], sample: true },
  { id: "jonas", name: "Jonas Berg", role: "Go-to-market lead", email: "jonas@example.com", url: null, topics: ["gtm", "pricing", "ai_gtm", "industry"], focus: ["outbound", "pricing page", "packaging", "pipeline", "sequence"], footprint: [], sample: true },
  { id: "ali", name: "Ali Rahimi", role: "CTO", email: "ali@example.com", url: null, topics: ["ai", "pmf", "ai_eng", "ainews"], focus: ["AI agents", "support tickets", "automation", "infrastructure", "triage"], footprint: [], sample: true },
];

export const topicsIn = (text: string) => (Object.keys(KEYWORDS) as TopicKey[]).filter((k) => KEYWORDS[k].test(text) || text.toLowerCase().includes(TOPICS[k][0].toLowerCase()));

export function newTeammate(x: { name: string; role: string; email?: string | null; url?: string | null }, taken: string[]): Teammate {
  let id = slug(x.name); while (taken.includes(id)) id += "-2";
  const url = x.url?.startsWith("https://") ? x.url : null;
  return { id, name: x.name.slice(0, 80), role: x.role.slice(0, 80), email: x.email?.trim() || null, url, topics: topicsIn(x.role), focus: [x.role.toLowerCase()], footprint: [] };
}

// Opt-in, per teammate the founder added: read their public page (or find it
// with Exa people search) and derive topics and focus keywords from it.
export async function enrich(m: Teammate, company: string): Promise<Teammate> {
  const q = { summary: { query: "In 2-3 sentences: what does this person work on, own and write or talk about professionally?" } };
  const res = m.url
    ? await exa().getContents([m.url], q)
    : await exa().search(`${m.name}, ${m.role}${company ? " at " + company : ""}`, { category: "people", numResults: 2, contents: q });
  const fp: Footprint[] = res.results.map((r) => ({ url: r.url, title: r.title ?? r.url, note: String((r as { summary?: string }).summary ?? "").slice(0, 400) }));
  const text = fp.map((f) => f.note).join(" ") + " " + m.role;
  const found = topicsIn(text);
  const kw = [...new Set((Object.keys(KEYWORDS) as TopicKey[]).flatMap((k) => (text.match(new RegExp(KEYWORDS[k].source, KEYWORDS[k].flags.replace("g", "") + "g")) ?? []).map((w) => w.toLowerCase())))];
  return { ...m, footprint: fp, topics: [...new Set([...m.topics, ...found])], focus: [...new Set([...m.focus, ...kw])].slice(0, 8) };
}

// Who owns a topic: someone the founder has routed it to OWNER_AFTER times,
// minus routes the teammate answered "not mine".
export function owners(routes: Route[]) {
  const n: Record<string, Record<string, number>> = {};
  for (const r of routes) { const c = ((n[r.topic] ??= {})[r.to] ??= 0); n[r.topic][r.to] = c + (r.answer === "no" ? -1 : 1); }
  const out: Record<string, { to: string; count: number }> = {};
  for (const [t, m] of Object.entries(n)) {
    const [to, count] = Object.entries(m).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (to && count >= OWNER_AFTER) out[t] = { to, count };
  }
  return out;
}

// Deterministic pick: routing history first, then topic coverage, then keyword overlap.
export function suggest(f: TeamFounder, a: Item): Suggestion {
  if (a.topic === "ai_ceo") return null; // the manager keeps CEO launches
  const team = f.team ?? [], routes = f.routes ?? [];
  if (a.to === "founder") return null; // founder-first cards stay with the founder
  const fixed = a.to ? team.find((m) => m.id === a.to) : null;
  if (fixed) {
    const b = a.basis;
    const why = b ? basisLine(b) : `${fixed.name.split(" ")[0]} owns ${fixed.focus[0]}`;
    return { to: fixed.id, name: fixed.name, score: 9, why };
  }
  if (!team.length) return null;
  const task = (a as Routable).task ?? "";
  const text = words(`${task} ${a.title} ${a.take} ${a.topicLabel}`);
  const scored = team.map((m) => {
    const past = routes.filter((r) => r.to === m.id && r.topic === a.topic);
    const hist = past.reduce((s, r) => s + (r.answer === "no" ? -1 : 1), 0);
    const own = m.topics.includes(a.topic as TopicKey);
    const cover = own || topicsIn(`${task} ${a.title} ${a.take}`).some((k) => m.topics.includes(k));
    const hits = m.focus.filter((k) => [...words(k)].some((w) => text.has(w)));
    const score = hist * 2 + (own ? 2.5 : cover ? 1.5 : 0) + hits.length * 0.5;
    const why = hist > 0 ? `you've sent ${hist} ${a.topicLabel.toLowerCase()} item${hist > 1 ? "s" : ""} to ${m.name.split(" ")[0]}`
      : cover ? `${m.name.split(" ")[0]} covers ${a.topicLabel} (${m.footprint.length ? "public footprint" : "role"})`
      : hits.length ? `matches ${m.name.split(" ")[0]}'s focus: ${hits.slice(0, 2).join(", ")}` : "";
    return { to: m.id, name: m.name, score, why };
  }).sort((x, y) => y.score - x.score);
  return scored[0].score > 0 ? scored[0] : null;
}

// Related podcast episodes for the teammate, via Exa restricted to podcast hosts.
export async function podcastsFor(a: Item, m: Teammate): Promise<Pod[]> {
  try {
    const since = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
    const r = await exa().search(`podcast episode for a ${m.role} about ${a.topicLabel.toLowerCase()}: ${a.title}`, {
      objective: `Find podcast episodes (not articles) a ${m.role} could listen to this week, closely related to: ${a.take || a.title}`,
      numResults: 6, includeDomains: PODCAST_HOSTS, startPublishedDate: since,
    });
    return r.results.filter((x) => x.url.startsWith("https://")).slice(0, 2).map((x) => ({ title: x.title ?? x.url, url: x.url, domain: domainOf(x.url), date: x.publishedDate ?? null }));
  } catch (e) { console.error("podcast search failed", e); return []; }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Sends only when DELEGATE_SEND=1 and Resend is set up. Otherwise the exact
// email goes to data/outbox/ and nothing leaves the machine.
async function deliver(f: TeamFounder, m: Teammate, r: Route) {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const from = f.name || "Your founder";
  const ans = (v: string) => `${base}/api/d?founder=${f.id}&route=${r.id}&v=${v}`;
  const subject = r.task ? `${from} delegated: ${r.task.slice(0, 80)}` : `${from} thinks this one is for you: ${r.title.slice(0, 80)}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:600px">
${r.task ? `<p style="font-size:13px;color:#666">Task</p><h2 style="font-size:20px;margin-top:0">${esc(r.task)}</h2><p>${esc(from)} is handing this task to you (${esc(r.why)}). Start here:</p>` : `<p>${esc(from)} read this in their Relay feed and sent it to you (${esc(r.why)}).</p>`}
<h2 style="font-size:18px"><a href="${esc(r.url)}">${esc(r.title)}</a></h2><p>${esc(r.take)}</p>
${r.podcasts.length ? `<p><b>To listen to</b></p><ul>${r.podcasts.map((p) => `<li><a href="${esc(p.url)}">${esc(p.title)}</a> · ${esc(p.domain)}</li>`).join("")}</ul>` : ""}
<p><b>What do you think?</b> Reply to this email, or:</p>
<p>Is this yours? <a href="${ans("yes")}">Yes, send me more like this</a> · <a href="${ans("no")}">Not mine</a></p></div>`;
  const live = process.env.DELEGATE_SEND === "1" && process.env.RESEND_API_KEY && process.env.RESEND_FROM && m.email && !m.email.endsWith("@example.com");
  if (!live) {
    const file = await toOutbox("delegate", f.id, { to: m.email, subject, html });
    return `Dry run: not sent${file ? `, saved to ${file}` : ""}`;
  }
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: process.env.RESEND_FROM!, to: m.email!, subject, html });
  return error ? `Send failed: ${error.message}` : `Emailed ${m.email}`;
}

// Route items from the latest issue. `to` may be omitted: the app picks.
export async function delegate(f: TeamFounder, issueNo: number, picks: { idx: number; to?: string }[]) {
  const is = f.issues.at(-1);
  if (!is || is.no !== issueNo) throw new Error("stale issue: reload the page");
  return route(f, picks.flatMap((p) => is.items[p.idx] ? [{ id: `${issueNo}-${p.idx}`, issue: issueNo, idx: p.idx, item: is.items[p.idx] as Routable, to: p.to }] : []));
}

// The delegation layer: any item (issue or task deck) goes to a teammate with
// a stated reason, an email with podcast picks, and routing events that feed
// the next issue. Repeated routing of a topic to one person makes them its owner.
export async function route(f: TeamFounder, picks: { id: string; issue: number; idx: number; item: Routable; to?: string }[]) {
  f.routes ??= [];
  const before = owners(f.routes);
  const done: Route[] = [], skipped: string[] = [];
  const events: ProfileEvent[] = [];
  for (const p of picks) {
    const a = p.item;
    if (f.routes.some((r) => r.id === p.id)) continue;
    const sg = suggest(f, a);
    const s = p.to ? { to: p.to, why: sg?.to === p.to ? sg.why : "you picked them" } : sg;
    const m = s && f.team?.find((x) => x.id === s.to);
    if (!s || !m) { skipped.push(a.title); continue; }
    const r: Route = { id: p.id, issue: p.issue, idx: p.idx, title: a.title, url: a.url, take: a.take, topic: a.topic, topicLabel: a.topicLabel, to: m.id, why: s.why, at: new Date().toISOString(), podcasts: [], delivery: "", task: a.task };
    r.podcasts = await podcastsFor(a, m);
    r.delivery = await deliver(f, m, r);
    await postRoute(f, r, m); // live demo: the hand-off also lands in Slack
    f.routes.push(r); done.push(r);
    const what = a.task ? `the task “${a.task.slice(0, 70)}”` : `“${a.title.slice(0, 70)}”`;
    events.push({ field: `Routing: ${a.topicLabel}`, before: "", after: `→ ${m.name}`, why: `You sent ${what} to ${m.name} (${s.why})`, topic: a.topic, source: "rule" });
  }
  // New owners: the founder sees less of that topic; the owner gets it forwarded.
  const after = owners(f.routes);
  for (const [topic, o] of Object.entries(after)) {
    if (before[topic]?.to === o.to) continue;
    const t = f.profile.topics.find((x) => x.id === topic);
    const m = f.team?.find((x) => x.id === o.to);
    if (!t || !m) continue;
    const b = t.weight; t.weight = clamp(t.weight + OWNER_SHIFT);
    events.push({ field: `${t.label} weight`, before: String(b), after: String(t.weight), why: `${m.name} now owns ${t.label.toLowerCase()} (you routed ${o.count} items to them), so you get fewer of these and they get them forwarded`, topic, source: "rule" });
  }
  f.pendingContext = [...(f.pendingContext ?? []), ...events];
  return { routes: done, skipped, events };
}

// The teammate's answer from the email corrects the router.
export function answer(f: TeamFounder, routeId: string, v: "yes" | "no") {
  const r = f.routes?.find((x) => x.id === routeId);
  if (!r || r.answer) return null;
  r.answer = v;
  const m = f.team?.find((x) => x.id === r.to);
  if (v === "no") f.pendingContext = [...(f.pendingContext ?? []), { field: `Routing: ${r.topicLabel}`, before: `→ ${m?.name ?? r.to}`, after: "weaker", why: `${m?.name ?? "Your teammate"} said “${r.title.slice(0, 60)}” wasn't for them`, topic: r.topic, source: "rule" }];
  return r;
}

// Stable shape of one delegated suggestion, for anything built on top of the
// delegation layer (e.g. turning suggestions into a prototype for the teammate).
export type DelegatedSuggestion = {
  id: string; at: string; task: string | null;
  resource: { title: string; url: string; take: string; topic: string };
  to: { id: string; name: string; role: string; email: string | null };
  why: string; podcasts: Pod[]; delivery: string; answer: "yes" | "no" | null;
};
export const suggestions = (f: TeamFounder): DelegatedSuggestion[] => (f.routes ?? []).map((r) => {
  const m = f.team?.find((x) => x.id === r.to);
  return { id: r.id, at: r.at, task: r.task ?? null, resource: { title: r.title, url: r.url, take: r.take, topic: r.topicLabel },
    to: { id: r.to, name: m?.name ?? r.to, role: m?.role ?? "", email: m?.email ?? null }, why: r.why, podcasts: r.podcasts, delivery: r.delivery, answer: r.answer ?? null };
});
