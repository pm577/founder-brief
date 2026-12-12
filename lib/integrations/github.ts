import { exa } from "../exa";
import { domainOf, type Founder } from "../profile";
import { DEFAULTS, keywordRule } from "./rules";
import type { Candidate, Inputs, Proposal, Source } from "./types";

// GitHub: the founder's public repos pushed in the last 30 days. Each repo's
// name, description and topics count as one text for the keyword rules.
// Works unauthenticated (60 requests/hour); GITHUB_TOKEN raises the limit.
const DAYS = 30, STALE_FALLBACK = 8;
type Repo = { name: string; description: string | null; topics?: string[]; pushed_at: string; fork: boolean; archived: boolean };

const repoText = (r: Repo) => [r.name.replace(/[-_]/g, " "), r.description ?? "", ...(r.topics ?? []).map((t) => t.replace(/-/g, " "))].join(" · ");

export function fromRepos(f: Founder, repos: Repo[], now = new Date()) {
  const since = now.getTime() - DAYS * 864e5;
  const own = repos.filter((r) => !r.fork && !r.archived).sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
  let active = own.filter((r) => Date.parse(r.pushed_at) >= since);
  let where = `you pushed to on GitHub in the last ${DAYS} days`;
  const notes = [`${active.length} active repos in the last ${DAYS} days`];
  // A quiet account still describes the company: fall back to the latest repos.
  if (!active.length && own.length) {
    active = own.slice(0, STALE_FALLBACK);
    where = "in your GitHub account";
    notes.push(`No pushes in ${DAYS} days, so the ${active.length} most recently updated repos were read instead`);
  }
  const res = keywordRule(f, active.map(repoText), { ...DEFAULTS, unit: ["repo", "repos"], where });
  return { events: res.events, notes: [...notes, ...res.notes] };
}

export function sampleRepos(now = new Date()): Repo[] {
  const d = (n: number) => new Date(now.getTime() - n * 864e5).toISOString();
  return [
    { name: "founder-brief", description: "Personal founder newsletter on Exa with an LLM feedback loop", topics: ["ai", "newsletter"], pushed_at: d(0), fork: false, archived: false },
    { name: "agent-evals", description: "Eval harness for Claude agents", topics: ["llm", "evals"], pushed_at: d(4), fork: false, archived: false },
    { name: "billing-service", description: "Stripe subscriptions and usage-based pricing", topics: [], pushed_at: d(9), fork: false, archived: false },
    { name: "old-site", description: "Landing page", topics: [], pushed_at: d(200), fork: false, archived: false },
  ];
}

// Exa finds the founder's GitHub account from what we already know (name,
// company, site), so they don't have to paste it. Each candidate is then checked
// against GitHub's own profile: a match on the profile's website or name marks it
// verified. Exactly one verified candidate is used without asking; otherwise the
// founder picks from the list (mode "confirm").
const RESERVED = new Set(["orgs", "topics", "features", "about", "pricing", "enterprise", "marketplace", "sponsors", "collections", "trending", "apps", "settings", "login", "search", "explore", "events", "readme", "customer-stories", "security", "solutions", "resources"]);
const gh = () => {
  const h: Record<string, string> = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "founder-brief" };
  if (process.env.GITHUB_TOKEN) h.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
};
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

export async function findGithub(hints: { name?: string; company?: string; site?: string }): Promise<Candidate[]> {
  const siteDomain = hints.site ? domainOf(/^https?:\/\//.test(hints.site) ? hints.site : `https://${hints.site}`) : "";
  const who = [hints.name, hints.company, siteDomain].filter(Boolean).join(" ");
  if (!who) return [];
  const r = await exa().search(`GitHub profile or repositories of ${who}`, {
    numResults: 10, includeDomains: ["github.com"],
    objective: `Find the GitHub user or organization account belonging to ${who}.`,
  });
  const byLogin = new Map<string, { url: string; evidence: string }>();
  for (const x of r.results) {
    const m = x.url.match(/^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})(?:[/?#]|$)/);
    if (!m || RESERVED.has(m[1].toLowerCase()) || byLogin.has(m[1].toLowerCase())) continue;
    byLogin.set(m[1].toLowerCase(), { url: x.url, evidence: (x.title ?? x.url).slice(0, 120) });
  }
  const top = [...byLogin.entries()].slice(0, 5);
  const checked = await Promise.all(top.map(async ([login, hit]): Promise<Candidate> => {
    const u = await fetch(`https://api.github.com/users/${login}`, { headers: gh(), cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null) as { login: string; name: string | null; blog: string | null; company: string | null } | null;
    const blog = u?.blog || null, name = u?.name || null;
    let verified: string | null = null;
    if (siteDomain && blog && domainOf(/^https?:/.test(blog) ? blog : `https://${blog}`) === siteDomain) verified = `profile website is ${siteDomain}`;
    else if (hints.name && name && norm(name) === norm(hints.name)) verified = `profile name is ${name}`;
    else if (hints.company && u?.company && norm(u.company).includes(norm(hints.company))) verified = `profile company is ${u.company}`;
    return { login: u?.login ?? login, url: hit.url, evidence: hit.evidence, name, blog, verified };
  }));
  return checked.sort((a, b) => Number(!!b.verified) - Number(!!a.verified));
}

async function resolveLogin(f: Founder, input?: Inputs): Promise<{ login: string | null; note?: string; candidates?: Candidate[] }> {
  const given = input?.github?.trim() || process.env.GITHUB_USER;
  if (given) return { login: given };
  if (!process.env.EXA_API_KEY) return { login: null };
  const c = await findGithub({ name: f.name || undefined, company: input?.company, site: input?.site ?? process.env.FOUNDER_SITE_URL });
  const ok = c.filter((x) => x.verified);
  if (ok.length === 1) return { login: ok[0].login, note: `Exa found github.com/${ok[0].login}; used it because its ${ok[0].verified}`, candidates: c };
  return { login: null, candidates: c };
}

export const github: Source = {
  id: "github",
  label: "GitHub",
  needs: ["EXA_API_KEY (finds the account)", "GITHUB_USER or input.github (skips the search)", "GITHUB_TOKEN (optional)"],
  configured: () => !!(process.env.GITHUB_USER || process.env.EXA_API_KEY),
  async propose(f, { sample, now = new Date(), input }): Promise<Proposal> {
    if (sample) return { source: "github", mode: "sample", ...fromRepos(f, sampleRepos(now), now) };
    const found = await resolveLogin(f, input);
    const login = found.login;
    if (!login) {
      if (found.candidates) return { source: "github", mode: "confirm", events: [], candidates: found.candidates,
        notes: [found.candidates.length ? `Exa found ${found.candidates.length} possible GitHub account(s). Send input.github with the right one.` : "Exa found no GitHub account. Send input.github."] };
      return { source: "github", mode: "sample", ...fromRepos(f, sampleRepos(now), now) };
    }
    if (!/^[A-Za-z0-9-]{1,39}$/.test(login)) throw new Error("Not a GitHub username");
    const r = await fetch(`https://api.github.com/users/${login}/repos?sort=pushed&per_page=50&type=owner`, { headers: gh(), cache: "no-store" });
    if (!r.ok) throw new Error(`GitHub returned ${r.status}${r.status === 403 ? " (rate limit: set GITHUB_TOKEN)" : ""}`);
    const res = fromRepos(f, (await r.json()) as Repo[], now);
    return { source: "github", mode: "live", events: res.events, notes: found.note ? [found.note, ...res.notes] : res.notes, candidates: found.candidates };
  },
};
