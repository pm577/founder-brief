import Exa from "exa-js";
import { domainOf, type Item, type PlanEntry, type Profile } from "./profile";

let client: Exa | null = null;
export const exa = () => (client ??= new Exa(process.env.EXA_API_KEY, process.env.EXA_BASE_URL || undefined));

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
        excludeDomains: x.excludeDomains.length ? x.excludeDomains : undefined,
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
    for (const { a, pref } of ranked.slice(0, x.n)) {
      seenSet.add(a.url);
      const hl = ((a as { highlights?: string[] }).highlights ?? []).join(" ").replace(/\s+/g, " ").trim();
      items.push({
        title: a.title ?? a.url, url: a.url, domain: domainOf(a.url), date: a.publishedDate ?? null,
        text: hl.slice(0, 1200), take: "", topic: x.id, topicLabel: x.label, preferred: pref,
      });
    }
    if (ranked.length < x.n) notes.push(`${x.label}: only ${ranked.length} of ${x.n} slots filled`);
  });
  return { items, notes };
}
