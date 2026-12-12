import Exa from "exa-js";
import { domainOf, type Item, type PlanEntry, type Profile } from "./profile";

let client: Exa | null = null;
export const exa = () => (client ??= new Exa(process.env.EXA_API_KEY, process.env.EXA_BASE_URL || undefined));

// Two outlets covering the same launch count as one story: at least 4 shared title words covering 60%+ of the shorter title.
const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "its", "is", "new", "how", "what", "why"]);
const toks = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9.\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)));
export const sameStory = (a: string, b: string) => {
  const x = toks(a), y = toks(b);
  const inter = [...x].filter((w) => y.has(w)).length;
  return inter >= 4 && inter / (Math.min(x.size, y.size) || 1) >= 0.6;
};

// One Exa search per plan entry, in parallel. Recency and exclusions are
// enforced by Exa; preference and dedupe are applied here.
export async function runPlan(p: Profile, plan: PlanEntry[], seen: string[]) {
  const seenSet = new Set(seen);
  const notes: string[] = [];
  const items: Item[] = [];
  const results = await Promise.allSettled(
    plan.map((x) =>
      exa().search(x.query, {
        objective: x.objective,
        numResults: x.n * 2 + 4, // headroom for dedupe against earlier issues
        startPublishedDate: x.startPublishedDate,
        excludeDomains: x.includeDomains ? undefined : x.excludeDomains.length ? x.excludeDomains : undefined,
        includeDomains: x.includeDomains,
        contents: { highlights: true },
      }),
    ),
  );
  results.forEach((r, i) => {
    const x = plan[i];
    if (r.status === "rejected") { notes.push(`${x.label}: search failed (${String(r.reason?.message ?? r.reason).slice(0, 120)})`); return; }
    const all = r.value.results;
    const fresh = all.filter((a) => a.url.startsWith("https://") && !/^https:\/\/([a-z0-9-]+\.)*exa\.ai(\/|$)/.test(a.url) && !seenSet.has(a.url));
    if (all.length - fresh.length) notes.push(`${x.label}: ${all.length - fresh.length} already-sent link(s) skipped`);
    const ranked = fresh
      .map((a) => ({ a, pref: p.prefer.includes(domainOf(a.url)) }))
      .sort((m, n) => Number(n.pref) - Number(m.pref)); // stable: Exa's order within each group
    let took = 0;
    for (const { a, pref } of ranked) {
      if (took >= x.n) break;
      if (items.some((o) => sameStory(o.title, a.title ?? ""))) { notes.push(`${x.label}: skipped a second outlet covering the same story`); continue; }
      took++;
      seenSet.add(a.url);
      const hl = ((a as { highlights?: string[] }).highlights ?? []).join(" ").replace(/\s+/g, " ").trim();
      items.push({
        title: a.title ?? a.url, url: a.url, domain: domainOf(a.url), date: a.publishedDate ?? null,
        text: hl.slice(0, 1200), take: "", topic: x.id, topicLabel: x.label, preferred: pref,
      });
    }
    if (took < x.n) notes.push(`${x.label}: only ${took} of ${x.n} slots filled`);
  });
  return { items, notes };
}
