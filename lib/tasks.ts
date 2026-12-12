// Task deck: the founder's current tasks, pulled from the systems they use,
// each with Exa resources chosen for that task. The founder swipes the deck:
// right/up/left rate the resource (same rules as the issue), down hands the
// task plus the resource to a teammate through the delegation layer.
//
// Unlike calendar context (which never stores titles), tasks keep their title:
// the card has to say which task it is for. Only the next 7 days are read.
import { writeTakeaways } from "./claude";
import { exa } from "./exa";
import { parseIcs, sampleEvents, type CalEvent } from "./integrations/calendar";
import { applyVotes, domainOf, REASONS, type Item, type Reason, type Vote } from "./profile";
import { route, suggest, topicsIn, type Routable, type Suggestion, type TeamFounder } from "./team";
import { TOPICS } from "./profile";
import { connected, workspaceTasks, type ProviderId, type WsFounder } from "./workspace";

export type TaskSource = "calendar" | "notion" | "manual" | "sample" | ProviderId;
export type Task = { id: string; title: string; due: string | null; source: TaskSource };
export type TaskCard = Routable & { key: string; taskId: string; task: string; due: string | null; source: TaskSource };
export type TaskFounder = TeamFounder & WsFounder & { tasks?: Task[]; taskCards?: TaskCard[]; taskRound?: number };

const PER_TASK = 2, MAX_TASKS = 5, HORIZON = 7;
const tid = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);

// Calendar events that look like work to prepare for (not 1:1s or lunch).
const SKIP = /\b(lunch|1:1|one-on-one|standup|stand-up|focus time|ooo|holiday|birthday)\b/i;
function fromCalendar(evs: CalEvent[], now: Date, source: TaskSource): Task[] {
  const until = now.getTime() + HORIZON * 864e5;
  return evs.filter((e) => e.start.getTime() >= now.getTime() - 864e5 && e.start.getTime() <= until && !SKIP.test(e.summary))
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((e) => ({ id: `cal-${tid(e.summary)}-${e.start.toISOString().slice(0, 10)}`, title: e.summary.slice(0, 120), due: e.start.toISOString(), source }));
}

// Notion tasks database: open items (Status not Done), title property only.
async function fromNotion(): Promise<Task[]> {
  const r = await fetch(`https://api.notion.com/v1/data_sources/${process.env.NOTION_TASKS_DB_ID}/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, "Notion-Version": "2026-03-11", "content-type": "application/json" },
    body: JSON.stringify({ page_size: 25 }),
  });
  if (!r.ok) throw new Error(`Notion ${r.status}`);
  const j = (await r.json()) as { results: { id: string; properties: Record<string, { type: string; title?: { plain_text: string }[]; status?: { name: string } | null; date?: { start: string } | null }> }[] };
  return j.results.flatMap((pg) => {
    const props = Object.values(pg.properties);
    const title = props.find((x) => x.type === "title")?.title?.map((t) => t.plain_text).join("") ?? "";
    const status = props.find((x) => x.type === "status")?.status?.name ?? "";
    const due = props.find((x) => x.type === "date")?.date?.start ?? null;
    return title && !/done|complete/i.test(status) ? [{ id: `notion-${pg.id}`, title: title.slice(0, 120), due, source: "notion" as const }] : [];
  });
}

export const taskSources = () => ({
  calendar: !!process.env.GCAL_ICS_URL,
  notion: !!(process.env.NOTION_TOKEN && process.env.NOTION_TASKS_DB_ID),
});

// Pull tasks from every connected system; sample week when none is connected.
export async function syncTasks(f: TaskFounder, opts: { sample: boolean; now?: Date }) {
  const now = opts.now ?? new Date();
  const got: Task[] = [], notes: string[] = [];
  const on = taskSources();
  // Systems plugged in on the Connect screen (fake workspace) come first.
  const ws = connected(f).length ? workspaceTasks(f, now) : null;
  if (ws) { got.push(...ws.tasks.map(({ id, title, due, source }) => ({ id, title, due, source }))); notes.push(...ws.notes); }
  if (!ws && (opts.sample || (!on.calendar && !on.notion))) got.push(...fromCalendar(sampleEvents(now), now, "sample"));
  else {
    if (on.calendar) {
      try { const r = await fetch(process.env.GCAL_ICS_URL!); got.push(...fromCalendar(parseIcs(await r.text()), now, "calendar")); }
      catch (e) { notes.push(`Calendar: ${(e as Error).message}`); }
    }
    if (on.notion) { try { got.push(...(await fromNotion())); } catch (e) { notes.push(`Notion: ${(e as Error).message}`); } }
  }
  const manual = (f.tasks ?? []).filter((t) => t.source === "manual");
  const seen = new Set<string>();
  f.tasks = [...manual, ...got].filter((t) => !seen.has(t.title.toLowerCase()) && seen.add(t.title.toLowerCase()));
  return notes;
}

export function addTask(f: TaskFounder, title: string, due: string | null) {
  const t: Task = { id: `manual-${tid(title)}-${Date.now().toString(36)}`, title: title.slice(0, 120), due, source: "manual" };
  f.tasks = [t, ...(f.tasks ?? [])];
  return t;
}

// Topic of a task: a profile topic it matches by keyword, else its own bucket
// (so routing history for one task doesn't spill onto unrelated ones).
function topicOf(f: TaskFounder, t: Task) {
  const hit = topicsIn(t.title)[0];
  const pt = hit && f.profile.topics.find((x) => x.id === hit);
  return pt ? { id: pt.id, label: pt.label } : hit ? { id: hit, label: TOPICS[hit][0] } : { id: `task:${t.id}`, label: "Task" };
}

// Exa search per task, built from the task title plus the founder's context.
export async function buildDeck(f: TaskFounder) {
  const tasks = (f.tasks ?? []).slice(0, MAX_TASKS);
  const p = f.profile;
  const since = new Date(Date.now() - 2 * 365 * 864e5).toISOString().slice(0, 10);
  const seen = new Set([...f.seen, ...(f.taskCards ?? []).map((c) => c.url)]);
  const notes: string[] = [];
  const res = await Promise.allSettled(tasks.map((t) => exa().search(
    `how a ${p.stage} ${p.sector} founder should handle this: ${t.title}`,
    { objective: `Concrete help for a founder whose task this week is "${t.title}". Prefer first-hand accounts of how a named company (e.g. Anthropic, Stripe, Linear) handled the same thing, then playbooks with specifics. Exclude vendor landing pages.`,
      numResults: PER_TASK + 4, startPublishedDate: since, excludeDomains: p.avoid.length ? p.avoid : undefined, contents: { highlights: true } })));
  const round = (f.taskRound ?? 0) + 1;
  const cards: TaskCard[] = [];
  res.forEach((r, i) => {
    const t = tasks[i], tp = topicOf(f, t);
    if (r.status === "rejected") { notes.push(`${t.title}: search failed`); return; }
    for (const a of r.value.results.filter((x) => x.url.startsWith("https://") && !seen.has(x.url)).slice(0, PER_TASK)) {
      seen.add(a.url);
      const hl = ((a as { highlights?: string[] }).highlights ?? []).join(" ").replace(/\s+/g, " ").trim();
      cards.push({ key: `t${round}-${cards.length}`, taskId: t.id, task: t.title, due: t.due, source: t.source,
        title: a.title ?? a.url, url: a.url, domain: domainOf(a.url), date: a.publishedDate ?? null, text: hl.slice(0, 1200), take: "",
        topic: tp.id, topicLabel: tp.label, preferred: p.prefer.includes(domainOf(a.url)) });
    }
  });
  await writeTakeaways(cards, p);
  f.taskCards = cards; f.taskRound = round;
  return notes;
}

export const deckView = (f: TaskFounder) => ({
  tasks: f.tasks ?? [], cards: f.taskCards ?? [], round: f.taskRound ?? 0, sources: taskSources(),
  suggestions: (f.taskCards ?? []).map((c): Suggestion => suggest(f, c)),
});

export type TaskAct = { key: string; kind: "vote"; vote: Vote; reason?: Reason | null } | { key: string; kind: "delegate"; to?: string } | { key: string; kind: "keep" };

// Ratings go through the same deterministic rules as the issue (applyVotes);
// delegations go through the delegation layer. Both land in pendingContext.
export async function submitDeck(f: TaskFounder, round: number, acts: TaskAct[]) {
  if (round !== f.taskRound) throw new Error("stale deck: reload the page");
  const cards = f.taskCards ?? [];
  const byKey = new Map(cards.map((c, i) => [c.key, { c, i }]));
  const rated: Item[] = [];
  for (const a of acts) {
    const x = byKey.get(a.key); if (!x || a.kind !== "vote") continue;
    rated.push({ ...x.c, vote: a.vote, reason: a.vote === "down" ? a.reason ?? null : null });
  }
  const voteEvents = applyVotes(f.profile, rated);
  f.pendingContext = [...(f.pendingContext ?? []), ...voteEvents];
  const del = await route(f, acts.flatMap((a) => {
    const x = byKey.get(a.key);
    return a.kind === "delegate" && x ? [{ id: `task-${round}-${x.i}`, issue: 0, idx: x.i, item: x.c, to: a.to }] : [];
  }));
  f.seen.push(...cards.map((c) => c.url));
  f.taskCards = []; f.taskRound = round + 1; // a resubmit of this deck is now stale
  const done = new Set(del.routes.map((r) => r.task));
  f.tasks = (f.tasks ?? []).filter((t) => !done.has(t.title)); // delegated tasks leave the founder's deck
  return { events: [...voteEvents, ...del.events], routes: del.routes, skipped: del.skipped };
}

export { REASONS };
