import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AI_ROLE_OF, type FreeDelta, type Item, type Profile } from "./profile";

const MODEL = "claude-opus-5-5";
let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

// Server-side fallbacks: on a policy decline the API reruns on a fallback model
// inside the same call. Effort low: these are short, well-specified jobs.
export async function ask<T extends z.ZodType>(schema: T, prompt: string): Promise<z.infer<T> | null> {
  const res = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(schema) },
    messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason === "refusal") return null;
  return res.parsed_output ?? null;
}

const Takes = z.object({ items: z.array(z.object({ i: z.number().int(), take: z.string(), use: z.string(), value: z.string(), score: z.number() })) });

export async function writeTakeaways(items: Item[], p: Profile, team = "") {
  const fallback = () => items.forEach((a) => { if (!a.take) a.take = a.text.split(/(?<=[.!?])\s/).slice(0, 2).join(" ").slice(0, 280); });
  if (!items.length) return;
  try {
    const out = await ask(Takes,
      `You write a weekly brief for a ${p.stage} founder building ${p.sector}.\n` +
      `For each article excerpt below, write one sentence of at most 30 words with the concrete takeaway for this founder. ` +
      `Use only what the excerpt says; if it says nothing usable, write what the piece covers.\n` +
      (team ? `The team and what each person works on:\n${team}\n` : "") +
      `Items marked with a role are AI launches. For those also write "use": how that person would use it this month in the work listed above, ` +
      `at most 20 words, starting with a verb; "value": why it adds value to the company, at most 20 words, tied to that work (time saved, cost, quality), ` +
      `hedged as an estimate where the excerpt gives no number; and "score" 1-10: how much the team's manager needs to know this right now ` +
      `(10 = a major release the team should act on this month, 1 = not a launch or not relevant). For items without a role, set use and value to "" and score to 0.\n\n` +
      items.map((a, i) => `[${i}]${AI_ROLE_OF[a.topic] ? ` (role: ${AI_ROLE_OF[a.topic]})` : ""} ${a.title}\n${a.text}`).join("\n\n"));
    out?.items.forEach((o) => { const a = items[o.i]; if (!a) return; a.take = o.take.slice(0, 300); if (AI_ROLE_OF[a.topic]) { a.use = o.use.slice(0, 200) || undefined; a.value = o.value.slice(0, 160) || undefined; a.score = Math.max(0, Math.min(10, Math.round(o.score))); } });
  } catch (e) { console.error("takeaways failed", e); }
  fallback();
}

const Delta = z.object({
  boost: z.array(z.object({ id: z.string(), delta: z.number() })),
  add: z.array(z.object({ label: z.string(), phrase: z.string(), weight: z.number() })),
  drop: z.array(z.object({ id: z.string() })),
});

// Free text -> the same rule vocabulary the deterministic rules use.
export async function interpretFree(free: string, p: Profile): Promise<FreeDelta | null> {
  try {
    return await ask(Delta,
      `A founder newsletter keeps a profile of weighted topics (0 to 1).\n` +
      `Current topics (id: label, weight): ${p.topics.map((t) => `${t.id}: ${t.label}, ${t.weight}`).join("; ")}.\n` +
      `The founder answered "what do you want more of next issue?" with:\n"""${free}"""\n\n` +
      `Map this to changes. Use "boost" (delta -0.4 to 0.4) for an existing topic it clearly refers to, ` +
      `"add" for a genuinely new topic (phrase: a search-ready description, 4-12 words; weight 0.5-0.9), ` +
      `"drop" for something they want less of. Leave arrays empty when nothing applies. Do not invent preferences they did not state.`);
  } catch (e) { console.error("interpretFree failed", e); return null; }
}
