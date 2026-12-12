// Company → org chart, from public profiles. The founder types their name and
// company; we find the founder's own profile first, which pins the company's
// profile page (so a namesake company is never mixed in), then search for
// people whose *current* role is at that page. Only business facts are kept:
// name, current title, profile link. Managers are inferred from titles (the
// founder confirms or edits every line before anything is saved).
import { exa } from "./exa";
import { DEPT_START, deptOf, FOUNDER_ID, ORG, type OrgPerson } from "./org";

export type Found = OrgPerson & { url?: string };
export type OrgResearch = {
  company: string; founderRole: string; about: string; size: string | null; page: string | null;
  people: Found[]; source: "web" | "demo"; notes: string[];
};

type R = { title?: string | null; url: string; text?: string; highlights?: string[] };
const textOf = (r: R) => [r.text ?? "", ...(r.highlights ?? [])].join("\n");
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "p";
const nameOf = (r: R) => (r.title ?? "").replace(/\s*[|–-]\s*LinkedIn.*$/i, "").split(/\s+[-|–]\s+/)[0].trim();

// "### Senior AI Engineer - [Example Co](https://www.linkedin.com/company/example-co) (Current)"
const CURRENT = /###\s*(?:(.+?)\s+-\s+)?\[([^\]]+)\]\(https?:\/\/[^)]*linkedin\.com\/company\/([^)/?#]+)[^)]*\)\s*\(Current\)/g;
function currentRoles(t: string) {
  return [...t.matchAll(CURRENT)].map((m) => ({ role: (m[1] ?? "").trim(), company: m[2].trim(), page: m[3].toLowerCase() }));
}
// "### Founding Engineer - Contoso Robotics (Current)" (no company link)
const plainRole = (t: string, company: string) => new RegExp(`###\\s*(.+?)\\s+-\\s+${esc(company)}\\s*\\(Current\\)`, "i").exec(t)?.[1]?.trim();

const isHead = (role: string) => /\b(co-?founder|chief|c[tofmpr]o\b|head|director|vp|lead|manager|founding)/i.test(role);

export async function researchOrg(name: string, company: string): Promise<OrgResearch> {
  const notes: string[] = [];
  const opts = { category: "people", contents: { text: { maxCharacters: 4000 } } } as const;
  const search = (q: string, n: number) => exa().search(q, { ...opts, numResults: n } as Parameters<ReturnType<typeof exa>["search"]>[1]).then((r) => r.results as R[]);

  // 1. The founder's own profile pins the company page.
  let page: string | null = null, founderRole = "Founder & CEO", about = "", size: string | null = null;
  try {
    const me = await search(`${name}, founder of ${company}`, 5);
    for (const r of me) {
      if (nameOf(r).toLowerCase() !== name.toLowerCase() && !nameOf(r).toLowerCase().startsWith(name.toLowerCase().split(" ")[0])) continue;
      const hit = currentRoles(textOf(r)).find((x) => x.company.toLowerCase() === company.toLowerCase());
      if (!hit) continue;
      page = hit.page; founderRole = hit.role || founderRole;
      const t = textOf(r);
      about = new RegExp(`${esc(company)}\\.\\s+([^\\n]+?)(?:\\s+${esc(company)} has|\\n|$)`).exec(t)?.[1]?.trim().slice(0, 200) ?? "";
      size = /has (\d+-\d+) employees/.exec(t)?.[1] ?? null;
      break;
    }
  } catch (e) { notes.push(`Founder search failed: ${(e as Error).message.slice(0, 100)}`); }
  if (!page) notes.push(`Couldn't confirm ${name}'s profile at ${company}; matching on the company name only.`);

  // 2. Everyone whose current role is at that page.
  const people = new Map<string, Found>();
  try {
    const q = page ? `people who currently work at ${company} (linkedin.com/company/${page})` : `people who currently work at ${company}`;
    const rs = (await Promise.all([search(q, 25), search(`${company} engineers, researchers and team members`, 15)])).flat();
    for (const r of rs) {
      const n = nameOf(r); if (!n || n.toLowerCase() === name.toLowerCase() || n.length > 60) continue;
      const t = textOf(r);
      const cur = currentRoles(t).find((x) => (page ? x.page === page : x.company.toLowerCase() === company.toLowerCase()));
      const role = cur ? cur.role || "Team member" : !page ? plainRole(t, company) : plainRole(t, company);
      if (!role) continue;
      const id = slug(n);
      if (!people.has(id) && id !== FOUNDER_ID) people.set(id, { id, name: n, role, dept: deptOf(role), manager: FOUNDER_ID, topics: [], focus: [], url: r.url });
    }
  } catch (e) { notes.push(`Team search failed: ${(e as Error).message.slice(0, 100)}`); }

  const found = [...people.values()];
  if (found.length < 2) {
    notes.push(`Found ${found.length} public profile${found.length === 1 ? "" : "s"} at ${company}: showing the demo company instead. Add your team by hand.`);
    return { company, founderRole, about, size, page, people: ORG.map((x) => ({ ...x })), source: "demo", notes };
  }
  return { company, founderRole, about, size, page, people: arrange(name, founderRole, found), source: "web", notes };
}

// Titles → reporting lines: co-founders, C-level, heads and leads report to the
// founder; everyone else reports to the first lead in their department, or to
// the founder if the department has none.
export function arrange(founder: string, founderRole: string, found: Found[]): Found[] {
  const heads = found.filter((x) => isHead(x.role));
  const out: Found[] = [{ id: FOUNDER_ID, name: founder, role: founderRole, dept: "ceo", manager: null, topics: ["ai_ceo", "leadership", "fundraising"], focus: ["strategy", "board", "hiring"] }];
  for (const x of found) {
    const lead = isHead(x.role) ? null : heads.find((h) => h.dept === x.dept);
    out.push({ ...x, manager: lead ? lead.id : FOUNDER_ID, topics: [...DEPT_START[x.dept as keyof typeof DEPT_START].topics], focus: [...DEPT_START[x.dept as keyof typeof DEPT_START].focus] });
  }
  return out;
}
