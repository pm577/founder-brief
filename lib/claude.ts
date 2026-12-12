import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { FreeDelta, Item, Profile } from "./profile";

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

const Takes = z.object({ items: z.array(z.object({ i: z.number().int(), take: z.string() })) });

export async function writeTakeaways(items: Item[], p: Profile) {
  const fallback = () => items.forEach((a) => { if (!a.take) a.take = a.text.split(/(?<=[.!?])\s/).slice(0, 2).join(" ").slice(0, 280); });
  if (!items.length) return;
  try {
    const out = await ask(Takes,
      `You write a weekly brief for a ${p.stage} founder building ${p.sector}.\n` +
      `For each article excerpt below, write one sentence of at most 30 words with the concrete takeaway for this founder. ` +
      `Use only what the excerpt says; if it says nothing usable, write what the piece covers.\n\n` +
      items.map((a, i) => `[${i}] ${a.title}\n${a.text}`).join("\n\n"));
    out?.items.forEach((o) => { if (items[o.i]) items[o.i].take = o.take.slice(0, 300); });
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
