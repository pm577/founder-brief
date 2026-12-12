import Exa from "exa-js";
import { domainOf, type Founder, type ProfileEvent } from "../profile";
import { DEFAULTS, keywordRule } from "./rules";
import type { Proposal, Source } from "./types";

// Websites, two inputs:
// - site: the founder's company site. Exa fetches the home page plus up to 4
//   subpages (pricing, careers, about...); each page counts as one text for the
//   keyword rules, so a site with a pricing page and a careers page nudges those topics.
// - reads: sites the founder already reads and trusts. Their domains go to the
//   preferred-sources list, which ranks them first in every issue.
// Pages are fetched by Exa, not by this server, so a pasted URL can't make the
// app call internal addresses.

const MAX_READS = 8;
let client: Exa | null = null;
const exa = () => (client ??= new Exa(process.env.EXA_API_KEY, process.env.EXA_BASE_URL || undefined));

function addReads(f: Founder, reads: string[]): ProfileEvent[] {
  const p = f.profile, out: ProfileEvent[] = [];
  for (const u of reads.slice(0, MAX_READS)) {
    const d = domainOf(/^https?:\/\//.test(u) ? u : `https://${u}`);
    if (!d || p.prefer.includes(d)) continue;
    if (p.avoid.includes(d)) continue; // an explicit "don't trust" wins over a pasted list
    p.prefer.push(d);
    out.push({ field: "Preferred sources", before: "", after: "+ " + d, why: `You listed ${d} as a site you read`, source: "rule" });
  }
  return out;
}

export function fromPages(f: Founder, pages: { url: string; text: string }[], reads: string[]) {
  const res = keywordRule(f, pages.map((x) => x.text.slice(0, 20000)), { ...DEFAULTS, unit: ["page", "pages"], where: "on your company site" });
  return { events: [...res.events, ...addReads(f, reads)], notes: [`${pages.length} pages read from your site`, ...res.notes] };
}

export const samplePages = [
  { url: "https://example-startup.com", text: "AI agents that run your HR admin. Book a demo." },
  { url: "https://example-startup.com/pricing", text: "Pricing: per-seat subscriptions, billing monthly or yearly." },
  { url: "https://example-startup.com/careers", text: "We're hiring: founding engineer, first sales hire. Interview process below." },
  { url: "https://example-startup.com/about", text: "Backed by angel investors. Seed round closed in 2026." },
];

export const website: Source = {
  id: "website",
  label: "Websites",
  needs: ["EXA_API_KEY", "FOUNDER_SITE_URL (or input.site)"],
  configured: () => !!(process.env.EXA_API_KEY && process.env.FOUNDER_SITE_URL),
  async propose(f, { sample, input }): Promise<Proposal> {
    const site = input?.site?.trim() || process.env.FOUNDER_SITE_URL;
    const reads = input?.reads ?? [];
    if (sample || !site || !process.env.EXA_API_KEY) {
      return { source: "website", mode: "sample", ...fromPages(f, site || sample ? samplePages : [], reads) };
    }
    const url = /^https?:\/\//.test(site) ? site : `https://${site}`;
    if (!domainOf(url)) throw new Error("Not a website address");
    const r = await exa().getContents([url], { text: { maxCharacters: 8000 }, subpages: 4, subpageTarget: ["pricing", "careers", "about", "product"] });
    const pages: { url: string; text: string }[] = [];
    for (const x of r.results as { url: string; text?: string; subpages?: { url: string; text?: string }[] }[]) {
      pages.push({ url: x.url, text: x.text ?? "" });
      for (const s of x.subpages ?? []) pages.push({ url: s.url, text: s.text ?? "" });
    }
    return { source: "website", mode: "live", ...fromPages(f, pages, reads) };
  },
};
