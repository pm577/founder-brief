// Profile model, query planning and the deterministic feedback rules.
// Every change to a profile goes through here and produces a ProfileEvent,
// which is what the "what changed and why" view renders.

export const TOPICS = {
  ainews: ["AI launches", "new AI models, tools, APIs and product launches"],
  ai_eng: ["AI launches · engineering", "AI model, coding agent or developer tool"],
  ai_gtm: ["AI launches · sales & marketing", "AI tool or feature for sales, marketing or customer success teams"],
  ai_repo: ["GitHub repo", "open-source AI agent tool, framework or MCP integration on GitHub"],
  ai_mcp: ["MCP server", "Model Context Protocol (MCP) server or connector that lets AI agents use a business tool such as an ATS, CRM, finance or website system"],
  industry: ["Industry news", "news about competitors, customers, regulation and funding in their market"],
  ai_ceo: ["AI launches · CEO", "AI tool or feature for a startup CEO: planning, hiring, investor updates or exec productivity"],
  ai_fin: ["AI launches · finance", "AI tool or feature for finance teams: forecasting, FP&A, accounting or spend"],
  fundraising: ["Fundraising", "raising a round and managing investors"],
  hiring: ["Hiring", "hiring the first key employees"],
  pricing: ["Pricing", "pricing and packaging"],
  gtm: ["Go-to-market", "go-to-market and early sales"],
  pmf: ["Product-market fit", "finding product-market fit"],
  ai: ["AI tooling", "using AI agents and tooling in a startup"],
  ops: ["Runway & finance", "runway, burn and finance operations"],
  leadership: ["Leadership", "founder leadership and managing a growing team"],
} as const;
export type TopicKey = keyof typeof TOPICS;

export const STYLES = {
  tactical: ["Tactical playbooks", "step-by-step playbook"],
  data: ["Data & benchmarks", "data-backed benchmark or research"],
  stories: ["Founder stories", "first-person founder essay"],
  news: ["News", "recent news analysis"],
} as const;
export type StyleKey = keyof typeof STYLES;

export const REASONS = {
  generic: "Too generic",
  stage: "Wrong stage",
  knew: "Already knew it",
  source: "Don't trust the source",
  topic: "Not interested in topic",
} as const;
export type Reason = keyof typeof REASONS;
export type Vote = "up" | "more" | "down";

export type Topic = { id: string; label: string; phrase: string; weight: number; mods: string[]; anchor: string | null; days?: number };
export type Profile = {
  stage: string; sector: string; style: StyleKey; recency: number;
  prefer: string[]; avoid: string[]; topics: Topic[];
  size?: number; // slots per issue; defaults to ISSUE_SIZE
};
export type PlanEntry = { id: string; label: string; n: number; query: string; objective: string; startPublishedDate: string; excludeDomains: string[]; includeDomains?: string[] };
export type Item = {
  title: string; url: string; domain: string; date: string | null; text: string; take: string;
  topic: string; topicLabel: string; preferred: boolean;
  vote?: Vote | null; reason?: Reason | null;
  use?: string; value?: string; // AI launches: how the owner uses it this month, and why it adds value to the company
  why?: string[];               // scripted demo cards: three reasons it adds value
  target?: { hours: number; text: string }; // Relay's estimate of what the card provides (hours saved + outcome)
  to?: string;                  // scripted demo cards: teammate id it goes to
  basis?: { source: string; from: string; date: string; about: string; quote: string; channel?: string }; // the workspace message it answers
  score?: number;                // AI launches: 1-10 relevance to the company right now; the manager sees the top 3
};
export type ProfileEvent = { field: string; before: string; after: string; why: string; topic?: string; source: "rule" | "free_text" };
export type Issue = { no: number; at: string; plan: PlanEntry[]; items: Item[]; notes: string[]; events: ProfileEvent[]; free?: string };
export type Founder = { id: string; name: string; email: string | null; profile: Profile; issues: Issue[]; seen: string[]; snapshots: Profile[];
  // Events written by integrations (e.g. calendar context) between issues; shown in the next issue's change list.
  pendingContext?: ProfileEvent[] };

export const ISSUE_SIZE = 6;
export const MAX_TOPICS = 4;
export const MIN_WEIGHT = 0.2;

export const clamp = (x: number) => Math.max(0, Math.min(1, Math.round(x * 100) / 100));
export const domainOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

export type Survey = { stage: string; sector: string; topics: TopicKey[]; style: StyleKey; focus: string };

export function newProfile(s: Survey): Profile {
  const topics: Topic[] = s.topics.slice(0, 4).map((k) => ({ id: k, label: TOPICS[k][0], phrase: TOPICS[k][1], weight: isAiNews(k) ? 0.9 : 0.7, mods: [], anchor: null, ...(isAiNews(k) ? { days: AI_NEWS_DAYS } : {}) }));
  const f = s.focus.trim();
  if (f) topics.unshift({ id: "focus", label: "This month: " + f.slice(0, 40), phrase: f, weight: 0.8, mods: [], anchor: null });
  const team = topics.length >= 3 && topics.every((t) => (AI_ROLE_TOPICS as readonly string[]).includes(t.id));
  return { stage: s.stage, sector: s.sector.trim() || "startup", style: s.style, recency: 60, prefer: [], avoid: [], topics, ...(team ? { size: 2 * topics.length } : {}) };
}

// "New in AI" is the lead topic: it starts heavier and keeps its own 14-day window,
// so it stays news even while the profile-wide window is longer.
export const AI_NEWS = "ainews";
export const AI_NEWS_DAYS = 30; // monthly: what each person can use right now
// Role-specific AI news topics: each maps to a teammate role, so every item can be forwarded.
export const AI_ROLE_TOPICS = ["ainews", "ai_repo", "ai_mcp", "industry", "ai_ceo", "ai_eng", "ai_gtm", "ai_fin"] as const;
// Who on a team uses each role topic; the CEO is the founder and keeps those items.
export const AI_ROLE_OF: Record<string, string> = { ai_ceo: "CEO", ai_eng: "CTO", ai_gtm: "go-to-market lead", ai_fin: "CFO", ainews: "whoever on the team it fits", ai_repo: "whoever on the team it fits", ai_mcp: "whoever owns that business tool", industry: "whoever on the team it affects" };
export const isAiNews = (id: string) => id === AI_NEWS || (AI_ROLE_TOPICS as readonly string[]).includes(id);
export const AI_NEWS_FLOOR = 3;
export const AI_NEWS_FLOOR_WEIGHT = 0.6;

// Largest-remainder allocation of ISSUE_SIZE slots across the top topics.
export function plan(p: Profile, now = new Date()): PlanEntry[] {
  const act = p.topics.filter((t) => t.weight >= MIN_WEIGHT).sort((a, b) => b.weight - a.weight).slice(0, MAX_TOPICS);
  const sum = act.reduce((s, t) => s + t.weight, 0) || 1;
  const size = p.size ?? ISSUE_SIZE;
  const raw = act.map((t) => (size * t.weight) / sum);
  const slots = raw.map((r) => Math.max(1, Math.floor(r)));
  const total = () => slots.reduce((a, b) => a + b, 0);
  while (total() < size && act.length) {
    let i = 0, best = -Infinity;
    raw.forEach((r, j) => { if (r - slots[j] > best) { best = r - slots[j]; i = j; } });
    slots[i]++;
  }
  while (total() > size) slots[slots.indexOf(Math.max(...slots))]--;
  // AI news leads: while its weight is at least AI_NEWS_FLOOR_WEIGHT it gets half the issue,
  // taken one slot at a time from the largest other topic (never below 1).
  const ai = act.findIndex((t) => t.id === AI_NEWS);
  if (ai >= 0 && !p.size && act[ai].weight >= AI_NEWS_FLOOR_WEIGHT) {
    while (slots[ai] < AI_NEWS_FLOOR) {
      let j = -1;
      slots.forEach((n, k) => { if (k !== ai && n > 1 && (j < 0 || n > slots[j])) j = k; });
      if (j < 0) break;
      slots[j]--; slots[ai]++;
    }
  }
  const sinceFor = (t: Topic) => new Date(now.getTime() - Math.min(p.recency, t.days ?? p.recency) * 864e5).toISOString().slice(0, 10);
  return act.map((t, i) => {
    if (isAiNews(t.id)) {
      let query = t.id === AI_NEWS
        ? `launch announcement of a newly released AI model, product, developer tool, agent framework, API or feature`
        : t.id === "industry" ? `news this month about competitors, customers, regulation or funding in the market of ${p.sector}, relevant to a team that sells and builds there`
        : t.id === "ai_repo" ? `GitHub repository of a new ${t.phrase}, released or trending this month`
        : t.id === "ai_mcp" ? `announcement or repository of a new ${t.phrase}`
        : `launch announcement of a newly released ${t.phrase}`;
      if (t.mods.length) query += `, ${t.mods.join(", ")}`;
      if (t.anchor) query += `, similar in angle to "${t.anchor}"`;
      let objective = `Only launches: a page announcing or reporting that a specific AI model, product, tool, API or feature was released in the last month, ideally from the company that shipped it. A ${p.stage} founder building ${p.sector} forwards it to the teammate who can use it.`;
      if (p.prefer.length) objective += ` Rank pages from ${p.prefer.join(", ")} higher.`;
      objective += " Exclude commentary, analysis, opinion, predictions, funding news, explainers, listicles and vendor landing pages.";
      return { id: t.id, label: t.label, n: slots[i], query, objective, startPublishedDate: sinceFor(t), excludeDomains: [...p.avoid], ...(t.id === "ai_repo" ? { includeDomains: ["github.com"] } : {}) };
    }
    let query = `${STYLES[p.style][1]} for ${p.stage} ${p.sector} founders about ${t.phrase}`;
    if (t.mods.length) query += `, ${t.mods.join(", ")}`;
    if (t.anchor) query += `, similar in angle to "${t.anchor}"`;
    let objective = `Find pieces a ${p.stage} founder building ${p.sector} can act on this week.`;
    if (p.prefer.length) objective += ` Rank pages from ${p.prefer.join(", ")} higher.`;
    objective += " Exclude generic listicles and vendor landing pages.";
    return { id: t.id, label: t.label, n: slots[i], query, objective, startPublishedDate: sinceFor(t), excludeDomains: [...p.avoid] };
  }).filter((x) => x.n > 0);
}

export const RULES: [string, string][] = [
  ["Useful", "topic weight +0.15, source domain added to preferred"],
  ["More like this", "topic weight +0.30, the item's title becomes an anchor in that topic's query"],
  ["Too generic", "adds 'specific numbers and named companies' to that topic's query"],
  ["Wrong stage", "pins the founder's stage into that topic's query"],
  ["Already knew it", "recency window halves (min 7 days), adds 'non-obvious' to the query"],
  ["Don't trust the source", "domain goes to the excluded sources list"],
  ["Not interested", `topic weight -0.35; under ${MIN_WEIGHT} it gets no slots`],
  ["Every issue", `top ${MAX_TOPICS} topics by weight share ${ISSUE_SIZE} slots; AI launches get ${AI_NEWS_FLOOR} while its weight is ${AI_NEWS_FLOOR_WEIGHT}+; sent URLs never repeat`],
  ["Free text", "Claude maps it to boost / add / drop, clamped to ±0.4, quoted as the reason"],
];

// Mutates p, returns the events. Deterministic: same feedback, same result.
export function applyVotes(p: Profile, items: Item[]): ProfileEvent[] {
  const log: ProfileEvent[] = [];
  const ev = (e: Omit<ProfileEvent, "source">) => log.push({ ...e, source: "rule" });
  const addMod = (t: Topic, m: string, why: string) => { if (!t.mods.includes(m)) { t.mods.push(m); ev({ field: `${t.label} query`, before: "", after: "+ " + m, why, topic: t.id }); } };
  const shift = (t: Topic, d: number, why: string) => { const b = t.weight; t.weight = clamp(t.weight + d); if (b !== t.weight) ev({ field: `${t.label} weight`, before: String(b), after: String(t.weight), why, topic: t.id }); };

  for (const a of items) {
    const t = p.topics.find((x) => x.id === a.topic);
    if (!t || !a.vote) continue;
    const by = `You marked “${a.title.slice(0, 70)}”`;
    if (a.vote === "up") {
      shift(t, 0.15, `${by} useful`);
      if (a.domain && !p.prefer.includes(a.domain) && !p.avoid.includes(a.domain)) { p.prefer.push(a.domain); ev({ field: "Preferred sources", before: "", after: "+ " + a.domain, why: `${by} useful` }); }
    } else if (a.vote === "more") {
      shift(t, 0.3, `${by} “more like this”`);
      const ob = t.anchor; t.anchor = a.title.slice(0, 90);
      ev({ field: `${t.label} query anchor`, before: ob ?? "none", after: t.anchor, why: `${by} “more like this”`, topic: t.id });
    } else {
      const r = a.reason ?? "topic";
      if (r === "topic") shift(t, -0.35, `${by} “not interested in topic”` + (t.weight - 0.35 < MIN_WEIGHT ? "; it drops out of the next issue" : ""));
      if (r === "generic") addMod(t, "with specific numbers and named companies", `${by} too generic`);
      if (r === "stage") addMod(t, `written for ${p.stage} stage, not later-stage companies`, `${by} wrong stage`);
      if (r === "knew") {
        const b = p.recency; p.recency = Math.max(7, Math.round(p.recency / 2));
        if (b !== p.recency) ev({ field: "Recency window", before: `${b} days`, after: `${p.recency} days`, why: `${by} “already knew it”` });
        addMod(t, "non-obvious or contrarian", `${by} “already knew it”`);
      }
      if (r === "source" && a.domain && !p.avoid.includes(a.domain)) {
        p.avoid.push(a.domain); p.prefer = p.prefer.filter((d) => d !== a.domain);
        ev({ field: "Excluded sources", before: "", after: "+ " + a.domain, why: `${by}: don't trust the source` });
      }
    }
  }
  return log;
}

export type FreeDelta = { boost: { id: string; delta: number }[]; add: { label: string; phrase: string; weight: number }[]; drop: { id: string }[] };

export function applyFree(p: Profile, free: string, d: FreeDelta): ProfileEvent[] {
  const why = `You wrote: “${free.slice(0, 120)}”`;
  const log: ProfileEvent[] = [];
  const lim = (x: number) => Math.max(-0.4, Math.min(0.4, x));
  for (const b of d.boost) {
    const t = p.topics.find((x) => x.id === b.id); if (!t) continue;
    const o = t.weight; t.weight = clamp(t.weight + lim(b.delta));
    log.push({ field: `${t.label} weight`, before: String(o), after: String(t.weight), why, topic: t.id, source: "free_text" });
  }
  d.add.slice(0, 2).forEach((x, i) => {
    const id = `free${Date.now()}${i}`, w = clamp(x.weight || 0.75), label = x.label.slice(0, 40);
    p.topics.push({ id, label, phrase: x.phrase.slice(0, 120), weight: w, mods: [], anchor: null });
    log.push({ field: "New topic", before: "", after: `${label} (${w})`, why, topic: id, source: "free_text" });
  });
  for (const x of d.drop) {
    const t = p.topics.find((y) => y.id === x.id); if (!t) continue;
    const o = t.weight; t.weight = clamp(t.weight - 0.4);
    log.push({ field: `${t.label} weight`, before: String(o), after: String(t.weight), why, topic: t.id, source: "free_text" });
  }
  return log;
}

export function removalReason(p: Profile, id: string) {
  const t = p.topics.find((x) => x.id === id);
  return t && t.weight < MIN_WEIGHT ? `weight under ${MIN_WEIGHT}` : `no longer in the top ${MAX_TOPICS} topics by weight`;
}
