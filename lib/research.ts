// Name-only onboarding: the founder types their name (and, optionally, their
// company) and Exa researches both the person and the company. Two passes:
//  - quick: six Exa lanes in parallel (person, company, funding news, GitHub,
//    talks and podcasts, own writing), back in a few seconds;
//  - deep: an Exa Agent run with a structured output schema and per-field
//    citations, polled by the page while the founder reads the quick results.
// Nothing is saved: the page shows every finding with its link, the founder
// edits the proposed survey, and only then is a founder created.
import { exa } from "./exa";
import { findGithub } from "./integrations/github";
import { match } from "./integrations/rules";
import { TOPICS, type StyleKey, type Survey, type TopicKey } from "./profile";

export type Hit = { title: string; url: string; snippet: string; date: string | null };
export type Lane = { id: string; label: string; query: string; hits: Hit[]; error?: string };
export type Field<T> = { value: T; why: string; sources: string[] };
export type Proposal = {
  name: string; company: Field<string>; role: Field<string>; site: Field<string>; github: Field<string>;
  stage: Field<string>; sector: Field<string>; topics: Field<TopicKey[]>; focus: Field<string>; style: StyleKey;
};
export type Deep = {
  role?: string; company?: string; companyUrl?: string; sector?: string; stage?: string; github?: string;
  currentFocus?: string; recentTopics?: string[];
};

const clean = (s: string, n = 300) => s.replace(/\s+/g, " ").trim().slice(0, n);
type R = { title?: string | null; url: string; publishedDate?: string; highlights?: string[]; text?: string; summary?: string };
const toHits = (rs: R[]): Hit[] => rs.filter((r) => r.url.startsWith("https://")).map((r) => ({
  title: clean(r.title ?? r.url, 140), url: r.url, date: r.publishedDate ?? null,
  snippet: clean((r.highlights ?? []).join(" ") || r.summary || r.text || "", 400),
}));

export async function quickResearch(name: string, company?: string): Promise<Lane[]> {
  const who = company ? `${name} (${company})` : name;
  const lanes: { id: string; label: string; query: string; opts: Record<string, unknown> }[] = [
    { id: "person", label: "Who they are", query: `${who}, founder: profile and current role`, opts: { category: "people", numResults: 5 } },
    { id: "company", label: "Company", query: company ? `${company}, the company founded by ${name}` : `company founded by ${name}`, opts: { category: "company", numResults: 5 } },
    ...(company ? [{ id: "team", label: "Company team and hiring", query: `${company} team, founders and open roles`, opts: { numResults: 5 } }] : []),
    { id: "news", label: "Funding and news", query: `${company ?? name} raises funding round or launches product`, opts: { category: "news", numResults: 5 } },
    { id: "talks", label: "Talks and podcasts", query: `podcast episode or interview with ${who}`, opts: { numResults: 5 } },
    { id: "writing", label: "Their own writing", query: `blog post or essay written by ${who}`, opts: { category: "personal site", numResults: 5 } },
  ];
  const settled = await Promise.allSettled(lanes.map((l) =>
    exa().search(l.query, { ...l.opts, contents: { highlights: true } } as Parameters<ReturnType<typeof exa>["search"]>[1])));
  const out: Lane[] = lanes.map((l, i) => {
    const s = settled[i];
    return s.status === "fulfilled"
      ? { id: l.id, label: l.label, query: l.query, hits: toHits(s.value.results as R[]) }
      : { id: l.id, label: l.label, query: l.query, hits: [], error: String((s.reason as Error)?.message ?? s.reason).slice(0, 160) };
  });
  // GitHub goes through the same discovery as the GitHub source: Exa finds
  // candidates, GitHub's own profile confirms them.
  const gh: Lane = { id: "github", label: "GitHub", query: `GitHub account of ${who}`, hits: [] };
  try {
    const site = out.find((l) => l.id === "company")?.hits[0]?.url;
    // Both the person's account and the company's org: an org named like the company verifies by name.
    const [mine, org] = await Promise.all([
      findGithub({ name, company, site }),
      company ? findGithub({ name: company, company, site }) : Promise.resolve([]),
    ]);
    const seen = new Set<string>();
    const c = [...org, ...mine].filter((x) => !seen.has(x.login.toLowerCase()) && seen.add(x.login.toLowerCase()))
      .sort((a, b) => Number(!!b.verified) - Number(!!a.verified)).slice(0, 6);
    gh.hits = c.map((x) => ({ title: `github.com/${x.login}${x.verified ? ` (verified: ${x.verified})` : ""}`, url: `https://github.com/${x.login}`, snippet: x.evidence, date: null }));
  } catch (e) { gh.error = String((e as Error).message).slice(0, 160); }
  out.splice(2, 0, gh);
  return out;
}

const STAGES: [RegExp, string][] = [
  [/\bpre-?seed\b/i, "pre-seed"], [/\bseed (round|funding|stage)|\braised? (a |its )?seed\b/i, "seed"],
  [/\bseries a\b/i, "Series A"], [/\bseries [b-f]\b/i, "Series B+"],
];

// Deterministic mapping from findings to the survey. Every field says why and links its sources.
export function propose(name: string, company: string | undefined, lanes: Lane[], deep?: Deep | null): Proposal {
  const all = lanes.flatMap((l) => l.hits.map((h) => ({ ...h, lane: l.id })));
  const hitsOf = (id: string) => lanes.find((l) => l.id === id)?.hits ?? [];
  const text = (h: Hit) => norm(`${h.title} ${h.url} ${h.snippet}`);
  const surname = norm(name.trim().split(/\s+/).at(-1) ?? name);
  // Names collide: a people search for a common name returns strangers, and a
  // company name can belong to several companies. Keep only hits that carry the
  // full name (people) or the company name (companies), and prefer a company
  // page that mentions the founder. Ambiguity is shown, never resolved silently.
  const people = hitsOf("person").filter((h) => norm(h.title).includes(norm(name)) || norm(h.snippet).includes(norm(name)));
  const atCompany = company ? people.filter((h) => text(h).includes(norm(company))) : people;
  // Any page, in any lane, that names both the founder and the company.
  const together = company ? all.find((h) => text(h).includes(norm(name)) && text(h).includes(norm(company))) : undefined;
  const person = atCompany[0] ?? together ?? (company ? undefined : people[0]);
  const comps = company ? hitsOf("company").filter((h) => text(h).includes(norm(company))) : hitsOf("company");
  const comp = comps.find((h) => text(h).includes(surname)) ?? comps[0];
  const compWhy = !comp ? (company ? `No company page named ${company} found` : "Not found")
    : text(comp).includes(surname) ? `Company page that mentions ${name}`
    : company ? `${comps.length > 1 ? `${comps.length} companies match` : "Matches"} “${company}” but doesn't mention ${name}: check this is yours`
    : "Top company result";
  const personWhy = person === together && !atCompany.length ? `Named together with ${company} on this page`
    : person ? (people.length > 1 ? `${people.length} profiles carry this name; this one mentions ${company}` : "Profile with your full name")
    : people.length ? `${people.length} people named ${name} found, none at ${company}: not used` : `No profile with the full name ${name}`;
  const ghHit = lanes.find((l) => l.id === "github")?.hits.find((h) => h.title.includes("verified"));

  let stage: Field<string> = { value: "seed", why: "No stage found; seed is the default", sources: [] };
  for (const [re, v] of STAGES) {
    const h = all.find((x) => re.test(`${x.title} ${x.snippet}`));
    if (h) { stage = { value: v, why: `“${clean(`${h.title}`, 80)}” mentions ${v}`, sources: [h.url] }; break; }
  }
  if (deep?.stage) stage = { value: normStage(deep.stage), why: "Exa deep research", sources: [] };

  const counts = new Map<TopicKey, { n: number; urls: string[] }>();
  for (const h of all) for (const k of Object.keys(TOPICS) as TopicKey[]) {
    if (match(k, `${h.title} ${h.snippet}`)) { const c = counts.get(k) ?? { n: 0, urls: [] }; c.n++; c.urls.push(h.url); counts.set(k, c); }
  }
  for (const t of deep?.recentTopics ?? []) for (const k of Object.keys(TOPICS) as TopicKey[]) {
    if (match(k, t)) { const c = counts.get(k) ?? { n: 0, urls: [] }; c.n += 2; counts.set(k, c); }
  }
  const top = [...counts.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 3);

  return {
    name,
    company: deep?.company ? { value: deep.company, why: "Exa deep research", sources: [] }
      : company ? { value: company, why: "You typed it", sources: [] }
      : { value: comp?.title ?? "", why: compWhy, sources: comp ? [comp.url] : [] },
    role: deep?.role ? { value: deep.role, why: "Exa deep research", sources: [] }
      : { value: person ? around(person.snippet, name) || clean(person.title, 100) : "", why: personWhy, sources: person ? [person.url] : people.slice(0, 3).map((h) => h.url) },
    site: deep?.companyUrl ? { value: deep.companyUrl, why: "Exa deep research", sources: [] }
      : { value: comp?.url ?? "", why: compWhy, sources: comps.slice(0, 3).map((h) => h.url) },
    github: deep?.github ? { value: deep.github, why: "Exa deep research", sources: [] }
      : ghHit ? { value: ghHit.url.replace("https://github.com/", ""), why: ghHit.title, sources: [ghHit.url] }
      : { value: "", why: "No GitHub account could be confirmed", sources: [] },
    stage,
    sector: deep?.sector ? { value: clean(deep.sector, 120), why: "Exa deep research", sources: [] }
      : { value: comp ? clean(comp.snippet.split(/(?<=[.!?])\s/)[0] ?? "", 120) : "", why: comp ? `First sentence of: ${compWhy}` : compWhy, sources: comp ? [comp.url] : [] },
    topics: { value: top.map(([k]) => k), why: top.length ? top.map(([k, c]) => `${TOPICS[k][0]}: ${c.n} finding${c.n > 1 ? "s" : ""}`).join("; ") : "No topic signals found", sources: [...new Set(top.flatMap(([, c]) => c.urls))].slice(0, 6) },
    focus: deep?.currentFocus ? { value: clean(deep.currentFocus, 200), why: "Exa deep research", sources: [] } : { value: "", why: "Filled by deep research when it finishes", sources: [] },
    style: "tactical",
  };
}

// The text right after the founder's name, e.g. "Sarah Johnson (…) Role: CTO".
const around = (t: string, name: string) => { const i = t.toLowerCase().indexOf(name.toLowerCase()); return i < 0 ? "" : clean(t.slice(i, i + 110), 110); };
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const normStage = (s: string) => (/pre/i.test(s) ? "pre-seed" : /series\s*a/i.test(s) ? "Series A" : /series/i.test(s) ? "Series B+" : "seed");

export const DEEP_SCHEMA = {
  type: "object",
  properties: {
    role: { type: "string", description: "Their current role and company, one line" },
    company: { type: "string" }, companyUrl: { type: "string", description: "Company website URL" },
    sector: { type: "string", description: "What the company builds, under 15 words" },
    stage: { type: "string", description: "Funding stage: pre-seed, seed, Series A, Series B or later, or unknown" },
    github: { type: "string", description: "GitHub username or org, only if clearly theirs" },
    currentFocus: { type: "string", description: "What they appear to be working on or announcing in the last 3 months, one sentence" },
    recentTopics: { type: "array", items: { type: "string" }, description: "Up to 6 themes from their recent talks, posts and news" },
  },
  required: ["role", "company", "sector", "stage", "currentFocus", "recentTopics"],
} as const;

export async function startDeep(name: string, company?: string) {
  const who = company ? `${name}, founder of ${company}` : name;
  const run = await exa().agent.runs.create({
    query: `Research ${who} for a personalised founder newsletter. Find their current role, the company they run, what it builds, its funding stage, their GitHub, and what they have been working on, talking about or announcing in the last three months (talks, podcasts, posts, launches, hiring, fundraising). Use only public, professional information. If several people share the name, pick the one that matches the company, and say unknown rather than guess.`,
    outputSchema: DEEP_SCHEMA as unknown as Record<string, unknown>,
    effort: "medium",
  });
  return run.id;
}

export async function readDeep(runId: string) {
  const r = await exa().agent.runs.get(runId);
  const structured = (r.output?.structured ?? null) as Deep | null;
  const citations = (r.output?.grounding ?? []).map((g) => ({ field: g.field, urls: g.citations.map((c) => c.url).slice(0, 3), confidence: g.confidence ?? null }));
  return { status: r.status, structured, citations, error: r.error ? String((r.error as { message?: string }).message ?? "failed") : null };
}

export const toSurvey = (p: Proposal): Survey => ({ stage: p.stage.value, sector: p.sector.value, topics: p.topics.value, style: p.style, focus: p.focus.value });
