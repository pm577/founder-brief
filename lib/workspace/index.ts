// Workspace: the systems a founder plugs in (Notion, Slack, Gmail, Calendar,
// GitHub, Linear, Drive). Each provider has a parser that turns that product's
// API response into tasks for this week. In fake mode (the default, and the
// demo) the response comes from ./fixtures; a live adapter only has to fetch
// the real response, because the parser is the same. Connections are kept on
// the founder record (`workspace.connected`), set by the fake OAuth flow.
import { parseIcs } from "../integrations/calendar";
import { FAKE, COMPANY } from "./fixtures";

export type ProviderId = keyof typeof FAKE;
export type WsTask = { id: string; title: string; due: string | null; source: ProviderId; from: string | null; why: string };
export type Provider = { id: ProviderId; label: string; account: string; scopes: string[]; reads: string };
export type WsFounder = { workspace?: { connected: Partial<Record<ProviderId, string>> } };

export const PROVIDERS: Provider[] = [
  { id: "notion", label: "Notion", account: `${COMPANY} workspace`, scopes: ["Read tasks database"], reads: "Open tasks assigned to you" },
  { id: "slack", label: "Slack", account: `${COMPANY}.slack.com`, scopes: ["channels:history", "im:history"], reads: "Messages that @mention you with an ask" },
  { id: "gmail", label: "Gmail", account: "you@theagentcompany.example", scopes: ["gmail.metadata"], reads: "Unread threads that need a reply (subject and sender only)" },
  { id: "calendar", label: "Google Calendar", account: "you@theagentcompany.example", scopes: ["calendar.readonly"], reads: "Meetings in the next 7 days worth preparing for" },
  { id: "github", label: "GitHub", account: `github.com/${COMPANY}`, scopes: ["issues:read"], reads: "Open issues assigned to you" },
  { id: "linear", label: "Linear", account: `${COMPANY} team`, scopes: ["read"], reads: "Your open issues" },
  { id: "drive", label: "Google Drive", account: "you@theagentcompany.example", scopes: ["drive.metadata.readonly"], reads: "Docs where someone asked for your review" },
];

const HORIZON = 7;
const clip = (s: string, n = 120) => s.replace(/\s+/g, " ").trim().slice(0, n);
const nameOf = (from: string) => from.replace(/\s*<.*>$/, "").trim();
const ASK = /\?|\b(can you|could you|need your|please|sign[- ]off|decide|review)\b/i;
const SKIP = /\b(lunch|1:1|one-on-one|standup|stand-up|focus time|ooo|holiday|birthday|retro)\b/i;

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export const PARSE: Record<ProviderId, (r: Any, now: Date) => WsTask[]> = {
  notion: (r) => r.results.flatMap((pg: Any) => {
    const props = Object.values(pg.properties) as Any[];
    const title = props.find((x) => x.type === "title")?.title?.map((t: Any) => t.plain_text).join("") ?? "";
    const status = props.find((x) => x.type === "status")?.status?.name ?? "";
    const due = props.find((x) => x.type === "date")?.date?.start ?? null;
    return title && !/done|complete/i.test(status) ? [{ id: `notion-${pg.id}`, title: clip(title), due, source: "notion" as const, from: null, why: `Notion task, ${status || "open"}` }] : [];
  }),
  slack: (r) => r.messages.filter((m: Any) => /<@U\w+>/.test(m.text) && ASK.test(m.text)).map((m: Any) => ({
    id: `slack-${m.ts}`, title: clip(`${m.name}: ${m.text.replace(/<@U\w+>\s*/g, "")}`), due: null, source: "slack" as const, from: m.name, why: `Asked you in ${m.channel}`,
  })),
  gmail: (r) => r.threads.flatMap((t: Any) => {
    const m = t.messages.at(-1), h = (k: string) => m.payload.headers.find((x: Any) => x.name === k)?.value ?? "";
    if (!m.labelIds.includes("UNREAD") || m.labelIds.some((l: string) => l.startsWith("CATEGORY_PROMOTIONS"))) return [];
    return [{ id: `gmail-${t.id}`, title: clip(`Reply to ${nameOf(h("From"))}: ${h("Subject")}`), due: null, source: "gmail" as const, from: nameOf(h("From")), why: "Unread, needs a reply" }];
  }),
  calendar: (ics: string, now) => parseIcs(ics)
    .filter((e) => e.start.getTime() >= now.getTime() - 36e5 && e.start.getTime() <= now.getTime() + HORIZON * 864e5 && !SKIP.test(e.summary))
    .map((e) => ({ id: `gcal-${e.start.toISOString()}-${e.summary.length}`, title: clip(`Prepare: ${e.summary}`), due: e.start.toISOString(), source: "calendar" as const, from: null, why: "On your calendar this week" })),
  github: (r) => r.filter((i: Any) => i.state === "open").map((i: Any) => ({
    id: `gh-${i.repository.full_name}-${i.number}`, title: clip(`${i.title} (#${i.number})`), due: null, source: "github" as const, from: null, why: `Assigned to you in ${i.repository.full_name}`,
  })),
  linear: (r) => r.data.issues.nodes.filter((i: Any) => !/done|cancel/i.test(i.state.name)).map((i: Any) => ({
    id: `linear-${i.identifier}`, title: clip(`${i.identifier} ${i.title}`), due: i.dueDate, source: "linear" as const, from: null, why: `Linear, ${i.state.name}`,
  })),
  drive: (r) => r.files.filter((f: Any) => f.comment && /@you\b/.test(f.comment)).map((f: Any) => ({
    id: `drive-${f.id}`, title: clip(`Review “${f.name}” for ${f.lastModifyingUser.displayName}`), due: null, source: "drive" as const, from: f.lastModifyingUser.displayName, why: clip(f.comment.replace(/@you\s*/, ""), 90),
  })),
};

// The fake API response for a provider. Live adapters would fetch here instead.
export const fetchFake = (id: ProviderId, now = new Date()) => FAKE[id](now);

export const connected = (f: WsFounder) => Object.keys(f.workspace?.connected ?? {}) as ProviderId[];

export function setConnected(f: WsFounder, id: ProviderId, on: boolean, now = new Date()) {
  const c = { ...(f.workspace?.connected ?? {}) };
  if (on) c[id] = now.toISOString(); else delete c[id];
  f.workspace = { connected: c };
}

// Tasks from every connected provider, earliest due first, undated last.
export function workspaceTasks(f: WsFounder, now = new Date()): { tasks: WsTask[]; notes: string[] } {
  const tasks: WsTask[] = [], notes: string[] = [];
  for (const id of connected(f)) {
    try { const got = PARSE[id](fetchFake(id, now), now); tasks.push(...got); notes.push(`${PROVIDERS.find((p) => p.id === id)!.label}: ${got.length} task${got.length === 1 ? "" : "s"}`); }
    catch (e) { notes.push(`${id}: ${(e as Error).message}`); }
  }
  // Earliest due first within each tool, then interleave the tools so a short
  // deck still shows something from every system that was plugged in.
  const due = (t: WsTask) => (t.due ? Date.parse(t.due) : Infinity);
  const byTool = connected(f).map((id) => tasks.filter((t) => t.source === id).sort((a, b) => due(a) - due(b)));
  const mixed: WsTask[] = [];
  for (let i = 0; byTool.some((l) => l[i]); i++) for (const l of byTool) if (l[i]) mixed.push(l[i]);
  return { tasks: mixed, notes };
}

export const isProvider = (s: string): s is ProviderId => s in FAKE;
