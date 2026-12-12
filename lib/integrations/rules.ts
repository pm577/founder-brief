import { clamp, TOPICS, type Founder, type ProfileEvent, type TopicKey } from "../profile";

// Shared, deterministic context rules. Sources turn their raw data into short
// texts (event titles, repo descriptions, page text); this counts which texts
// match each topic's keyword list and turns the counts into ProfileEvents.
// Reasons name the keywords and counts, never the underlying text.

export const KEYWORDS: Record<TopicKey, RegExp> = {
  fundraising: /\b(investors?|vc|angels?|pitch(?:ing)?|term sheet|fundrais\w*|seed|series [a-c]|cap table|due diligence)\b/i,
  hiring: /\b(interviews?|candidates?|hiring|recruit\w*|onboarding|offer call|careers|we'?re hiring)\b/i,
  pricing: /\b(pricing|packaging|price|billing|subscriptions?|stripe)\b/i,
  gtm: /\b(sales|demo|prospects?|pipeline|discovery|customer call|outbound|leads?|crm|landing page)\b/i,
  pmf: /\b(user interviews?|customer interviews?|user test\w*|feedback session|churn|retention|analytics|activation)\b/i,
  ai: /\b(AI|LLM|agents?|copilot|automation|gpt|claude|rag|embeddings?|mcp)\b/i,
  ops: /\b(budget|runway|burn|board|accounting|finance|bookkeeping|audit|invoic\w*)\b/i,
  ainews: /\b(launch(?:ed|es)?|release[sd]?|new model|model release|api access|beta access|changelog|keynote|dev ?day)\b/i,
  ai_eng: /\b(coding agent|copilot|code review|developer tools?|sdk|api|model release|llm)\b/i,
  ai_gtm: /\b(ai sdr|sales agent|ai outbound|marketing ai|ai copywriting|crm ai)\b/i,
  ai_fin: /\b(ai forecasting|fp&a|ai accounting|finance agent|spend management)\b/i,
  industry: /\b(competitor|regulation|ai act|acquisition|acquires|raises|funding round)\b/i,
  ai_ceo: /\b(ai chief of staff|exec assistant ai|board deck ai)\b/i,
  ai_repo: /\bgithub\.com\/[\w-]+\/[\w.-]+/i,
  ai_mcp: /\b(mcp server|model context protocol)\b/i,
  leadership: /\b(1:1|one-on-one|offsite|all[- ]hands|retro|team lead|performance review)\b/i,
};
// "AI" as a word is too common lowercase ("said" is safe thanks to \b, but "ai" in slugs is noisy); require upper case for the bare token.
const AI_BARE = /\bai\b/i;

export type RuleOpts = {
  unit: [string, string];  // singular/plural noun, e.g. ["event", "events"]
  where: string;           // e.g. "in your calendar for the next 14 days"
  step: number; maxBoost: number; newMin: number; newWeight: number;
};
export const DEFAULTS = { step: 0.1, maxBoost: 0.2, newMin: 2, newWeight: 0.55 };

export function match(key: TopicKey, text: string) {
  const m = text.match(KEYWORDS[key])?.[0];
  if (key === "ai" && m && AI_BARE.test(m) && !/\bAI\b/.test(text)) return null;
  return m?.toLowerCase() ?? null;
}

// Mutates f.profile (callers persist only when applying). Returns events and notes.
export function keywordRule(f: Founder, texts: string[], o: RuleOpts) {
  const p = f.profile, events: ProfileEvent[] = [], notes: string[] = [];
  for (const key of Object.keys(KEYWORDS) as TopicKey[]) {
    const hits = texts.map((t) => match(key, t)).filter((x): x is string => !!x);
    if (!hits.length) continue;
    const words = [...new Set(hits)].slice(0, 3).map((w) => `“${w}”`).join(", ");
    const why = `${hits.length} ${hits.length > 1 ? o.unit[1] : o.unit[0]} ${o.where} mention${hits.length > 1 ? "" : "s"} ${words}`;
    const t = p.topics.find((x) => x.id === key);
    if (t) {
      const before = t.weight; t.weight = clamp(t.weight + Math.min(o.maxBoost, o.step * hits.length));
      if (t.weight !== before) events.push({ field: `${t.label} weight`, before: String(before), after: String(t.weight), why, topic: t.id, source: "rule" });
    } else if (hits.length >= o.newMin) {
      const [label, phrase] = TOPICS[key];
      p.topics.push({ id: key, label, phrase, weight: o.newWeight, mods: [], anchor: null });
      events.push({ field: "New topic", before: "", after: `${label} (${o.newWeight})`, why, topic: key, source: "rule" });
    } else notes.push(`${TOPICS[key][0]}: ${hits.length} matching ${o.unit[0]}, below the ${o.newMin} needed to add the topic`);
  }
  return { events, notes };
}
