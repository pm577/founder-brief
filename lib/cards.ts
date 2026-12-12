// Launch cards: the one shape every surface shares (web, Slack, MCP, later
// Teams or Google Chat). A card is an AI launch from the latest issue, the
// teammate it would go to, and a "worth switching?" report. The CEO answers
// Yes (delegate to that teammate) or No (record it, nothing is sent).
//
// The report scores five questions a founder asked in the team discussion:
// time to switch, ease for employees, whether context ports, whether the
// result is significantly better, and whether it will stay better. Rules give
// every card a report instantly; Claude can write a richer one on request
// (worth_switching), cached per URL. Card state lives in extra JSON fields on
// the founder record, like the team, so Profile and the store are unchanged.
import { z } from "zod";
import { ask } from "./claude";
import type { Founder, Item, ProfileEvent } from "./profile";
import { route, SAMPLE_TEAM, suggest, type TeamFounder } from "./team";

export type Tool = { name: string; kind: Kind; users: string };
export type Kind = "model" | "devtool" | "assistant" | "workspace" | "product";
export type DimKey = "time" | "ease" | "context" | "better" | "lasting";
export type Dim = { key: DimKey; label: string; score: number; note: string };
export type Verdict = "switch" | "pilot" | "wait";
export type SwitchReport = { kind: Kind; replaces: string | null; verdict: Verdict; summary: string; dims: Dim[]; source: "rules" | "claude" };
export type Decision = { answer: "yes" | "no"; at: string; to?: string; delivery?: string };
export type Card = {
  id: string; title: string; url: string; source: string; date: string | null; take: string; topic: string;
  goesTo: { id: string; name: string; role: string; why: string } | null;
  decision: Decision | null; worthSwitching: SwitchReport;
};
export type CardFounder = TeamFounder & { stack?: Tool[]; switching?: Record<string, SwitchReport>; decisions?: Record<string, Decision> };

// What the demo company already pays for. A real founder sets f.stack.
export const DEMO_STACK: Tool[] = [
  { name: "ChatGPT Team", kind: "assistant", users: "everyone" },
  { name: "Claude API", kind: "model", users: "the product" },
  { name: "GitHub Copilot", kind: "devtool", users: "engineering" },
  { name: "Notion AI", kind: "workspace", users: "everyone" },
];

export const DIMS: Record<DimKey, string> = {
  time: "Time to switch",
  ease: "Easy for employees",
  context: "Context comes along",
  better: "Significantly better",
  lasting: "Stays better",
};

const isLaunch = (a: Item) => a.topic === "ainews" || a.topic.startsWith("ai_");

export function kindOf(text: string): Kind {
  if (/\b(SDK|CLI|IDE|coding agent|code review|copilot|cursor|agent framework|developer tool|MCP server)\b/i.test(text)) return "devtool";
  if (/\b(notes?|docs|meetings?|workspace|wiki|knowledge base|calendar|inbox)\b/i.test(text)) return "workspace";
  if (/\b(chat ?(app|bot)|assistant|desktop app|browser|ChatGPT|Copilot app)\b/i.test(text)) return "assistant";
  if (/\b(model|GPT-?\d|Claude|Gemini|Llama|Mistral|Qwen|DeepSeek|open[- ]weights?|API)\b/i.test(text)) return "model";
  return "product";
}

// Deterministic report: same card, same stack, same answer. Every note says why.
export function rulesReport(a: Item, stack: Tool[]): SwitchReport {
  const text = `${a.title} ${a.take} ${a.text}`;
  const kind = kindOf(text);
  const cur = stack.find((t) => t.kind === kind) ?? null;
  const vs = cur ? `vs ${cur.name}` : "nothing in the stack does this yet";
  const per: Record<Kind, [number, string, number, string]> = {
    model: [4, "a model behind an API swaps in hours to a day, plus an eval run", 5, "employees don't see a model swap"],
    devtool: [3, "about a week for engineers to move settings, keys and habits", 3, "only engineering changes habits"],
    assistant: [2, "two to four weeks: seats, SSO, permissions and a short training", 2, "everyone has to change a daily habit"],
    workspace: [2, "two to four weeks: content, permissions and integrations move", 2, "everyone has to relearn where things live"],
    product: [3, "a short trial before anyone can say", 3, "depends on who uses it"],
  };
  const [ts, tn, es, en] = per[kind];
  const ports = /\b(import|migrat\w*|export|MCP|compatible|open standard|drop-in)\b/i.exec(text);
  const ctx: [number, string] = ports ? [4, `the launch mentions "${ports[0]}"`]
    : kind === "model" ? [4, "prompts and tools carry over; re-run your evals"]
    : kind === "workspace" || kind === "assistant" ? [2, "chat history, docs and permissions rarely move cleanly"]
    : [3, "unclear from the launch; ask the vendor about import"];
  const ev = text.match(/\b\d+(?:\.\d+)?\s?(?:%|x|×)|\b(?:SWE-bench|benchmark\w*|faster|cheaper|price cut|half the (?:cost|price))\b/gi) ?? [];
  const uniq = [...new Set(ev.map((e) => e.toLowerCase()))];
  const better: [number, string] = uniq.length >= 2 ? [4, `the coverage names numbers: ${uniq.slice(0, 3).join(", ")}`]
    : uniq.length === 1 ? [3, `one claim backs it: ${uniq[0]}`]
    : [2, "launch claims only, no numbers in the coverage"];
  const open = /\bopen[- ](?:source|weights?)\b/i.test(text);
  const lasting: [number, string] = open ? [4, "open weights or source: you keep it even if the vendor moves on"]
    : kind === "model" ? [2, "frontier labs overtake each other within months"]
    : [3, "a product moat, but competitors copy features within a quarter"];
  const dims: Dim[] = [
    { key: "time", label: DIMS.time, score: ts, note: tn },
    { key: "ease", label: DIMS.ease, score: es, note: en },
    { key: "context", label: DIMS.context, score: ctx[0], note: ctx[1] },
    { key: "better", label: DIMS.better, score: better[0], note: `${better[1]} (${vs})` },
    { key: "lasting", label: DIMS.lasting, score: lasting[0], note: lasting[1] },
  ];
  return finish({ kind, replaces: cur?.name ?? null, dims, source: "rules" });
}

function finish(r: Omit<SwitchReport, "verdict" | "summary">): SwitchReport {
  const avg = r.dims.reduce((s, d) => s + d.score, 0) / r.dims.length;
  const better = r.dims.find((d) => d.key === "better")!.score;
  const verdict: Verdict = avg >= 3.6 && better >= 4 ? "switch" : avg >= 2.8 ? "pilot" : "wait";
  const weakest = [...r.dims].sort((x, y) => x.score - y.score)[0];
  const what = r.replaces ? `instead of ${r.replaces}` : "as a new tool";
  const summary = verdict === "switch" ? `Worth switching ${what}: it scores well on every question.`
    : verdict === "pilot" ? `Pilot it ${what} with one person for two weeks. Weakest point: ${weakest.label.toLowerCase()} (${weakest.note}).`
    : `Wait. ${weakest.label}: ${weakest.note}.`;
  return { ...r, verdict, summary };
}

const ClaudeReport = z.object({
  replaces: z.string().nullable(),
  dims: z.array(z.object({ key: z.enum(["time", "ease", "context", "better", "lasting"]), score: z.number().int().min(1).max(5), note: z.string() })),
});

// Claude reads the launch against the stack. Falls back to the rules on any failure.
export async function claudeReport(a: Item, stack: Tool[]): Promise<SwitchReport> {
  const base = rulesReport(a, stack);
  try {
    const out = await ask(ClaudeReport,
      `A company asks whether a new AI launch is worth switching to.\n` +
      `Tools they use now: ${stack.map((t) => `${t.name} (${t.kind}, used by ${t.users})`).join("; ")}.\n` +
      `Launch: ${a.title}\n${a.take}\n${a.text.slice(0, 1500)}\n\n` +
      `Score each of these 1 (bad) to 5 (good), with one short sentence each that names the concrete reason. ` +
      `Use only the launch text and general knowledge of how such switches go; if the text doesn't say, say so and score 2 or 3.\n` +
      `time: how quickly the company could switch (5 = hours). ease: how natural it is for employees. ` +
      `context: whether their prompts, docs and history can be carried over. better: whether results are significantly better than what they use now. ` +
      `lasting: whether it will likely stay better for 6+ months. replaces: which of their tools it would replace, or null.`);
    if (!out || out.dims.length < 5) return base;
    const dims = (Object.keys(DIMS) as DimKey[]).map((k) => {
      const d = out.dims.find((x) => x.key === k);
      return d ? { key: k, label: DIMS[k], score: d.score, note: d.note.slice(0, 220) } : base.dims.find((x) => x.key === k)!;
    });
    const replaces = out.replaces && stack.some((t) => t.name === out.replaces) ? out.replaces : base.replaces;
    return finish({ kind: base.kind, replaces, dims, source: "claude" });
  } catch (e) { console.error("worth switching failed", e); return base; }
}

const parseId = (id: string) => { const m = /^(\d+)-(\d+)$/.exec(id); return m ? { issue: +m[1], idx: +m[2] } : null; };
const itemFor = (f: Founder, id: string) => {
  const p = parseId(id); const is = p && f.issues.find((x) => x.no === p.issue);
  return p && is?.items[p.idx] ? { ...p, item: is.items[p.idx] } : null;
};
const ensureTeam = (f: CardFounder) => { if (!f.team?.length) { f.team = SAMPLE_TEAM.map((m) => ({ ...m })); return true; } return false; };

// The cards for the latest issue: AI launches only; all items if the issue has none.
export function cards(f: CardFounder): Card[] {
  const is = f.issues.at(-1);
  if (!is) return [];
  const stack = f.stack ?? DEMO_STACK;
  const tf: TeamFounder = f.team?.length ? f : { ...f, team: SAMPLE_TEAM };
  const launches = is.items.map((a, idx) => ({ a, idx })).filter(({ a }) => isLaunch(a));
  return (launches.length ? launches : is.items.map((a, idx) => ({ a, idx }))).map(({ a, idx }) => {
    const id = `${is.no}-${idx}`;
    const s = suggest(tf, a);
    const m = s && tf.team!.find((x) => x.id === s.to);
    return {
      id, title: a.title, url: a.url, source: a.domain, date: a.date, take: a.take, topic: a.topicLabel,
      goesTo: m ? { id: m.id, name: m.name, role: m.role, why: s!.why.replace(/ via Exa/g, "") } : null,
      decision: f.decisions?.[id] ?? null,
      worthSwitching: f.switching?.[a.url] ?? rulesReport(a, stack),
    };
  });
}

export async function worthSwitching(f: CardFounder, id: string) {
  const it = itemFor(f, id);
  if (!it) throw new Error("unknown card");
  const r = await claudeReport(it.item, f.stack ?? DEMO_STACK);
  if (r.source === "claude") (f.switching ??= {})[it.item.url] = r;
  return r;
}

// Yes: the card goes to the suggested teammate (or `to`) through the delegation
// layer, which emails them (dry run unless DELEGATE_SEND=1). No: recorded and
// shown in the next issue's change list; nothing is sent and no weight moves.
export async function answerCard(f: CardFounder, id: string, answer: "yes" | "no", to?: string) {
  const it = itemFor(f, id);
  if (!it) throw new Error("unknown card");
  if (f.decisions?.[id]) return { card: id, decision: f.decisions[id], already: true, notes: [] as string[] };
  const notes: string[] = [];
  let d: Decision = { answer, at: new Date().toISOString() };
  if (answer === "yes") {
    if (ensureTeam(f)) notes.push("No team on file, so the sample team (CFO, go-to-market lead, CTO) was added.");
    if (to && !f.team!.some((m) => m.id === to)) throw new Error(`unknown teammate: ${to}`);
    const out = await route(f, [{ id, issue: it.issue, idx: it.idx, item: it.item, to }]);
    const r = out.routes[0] ?? f.routes?.find((x) => x.id === id);
    if (!r) throw new Error("no teammate fits this card; pass `to` with a teammate id");
    d = { ...d, to: r.to, delivery: r.delivery };
  } else {
    const ev: ProfileEvent = { field: "Launch cards", before: "", after: "no", why: `You said no to “${it.item.title.slice(0, 70)}”`, topic: it.item.topic, source: "rule" };
    f.pendingContext = [...(f.pendingContext ?? []), ev];
  }
  (f.decisions ??= {})[id] = d;
  return { card: id, decision: d, already: false, notes };
}
