// Where a person the founder adds by hand belongs: the team (and its lead) whose people do
// the closest work. Deterministic keyword tags, so it works offline on stage; the API route
// may ask Claude first and falls back to this.
import { DEPT_LABEL, FOUNDER_ID, type OrgPerson } from "./org";

const TAGS: [string, RegExp][] = [
  ["platform", /\b(back-?end|front-?end|full-?stack|web|api|platform|infra(structure)?|devops|sre|cloud|software|product|design(er)?|ux|ui|svelte|typescript|react|data engineer|orchestrat\w*|cli)\b/i],
  ["ml", /\b(ml|machine learning|research(er)?|policy|policies|vla|learning|model|models|training|scientist|rl|reinforcement|foundation|mlops)\b/i],
  ["robotics", /\b(robot\w*|hardware|integration|deploy\w*|field|mechatronic\w*|embedded|ros|edge|controls?|manipulation|teleop\w*|embodied)\b/i],
  ["commercial", /\b(sales|account|marketing|growth|gtm|customer success|partnership\w*|business development|bd|commercial|finance|cfo|operations|people|hr|recruit\w*|talent)\b/i],
];
export const tagsOf = (s: string) => TAGS.filter(([, re]) => re.test(s)).map(([t]) => t);

export type Team = { head: string; label: string; text: string };
export function teamsOf(people: OrgPerson[]): Team[] {
  const below = (id: string): OrgPerson[] => people.filter((x) => x.manager === id).flatMap((x) => [x, ...below(x.id)]);
  return people.filter((x) => x.manager === FOUNDER_ID).map((h) => {
    const all = [h, ...below(h.id)];
    return { head: h.id, label: h.deptLabel ?? DEPT_LABEL[h.dept as keyof typeof DEPT_LABEL] ?? h.dept,
      text: all.map((x) => [x.role, x.works ?? "", x.focus.join(" "), x.deptLabel ?? ""].join(" ")).join(" · ") };
  });
}

// Best team for a role, or null when nothing fits (then the person reports to the founder).
export function placeByKeywords(role: string, teams: Team[]): string | null {
  const want = tagsOf(role);
  if (!want.length || want.includes("commercial")) return null;
  let best: string | null = null, top = 0;
  for (const t of teams) {
    const words = t.text.split(/[\s,;:/&·()-]+/);
    const counts = Object.fromEntries(TAGS.map(([k, re]) => [k, words.filter((w) => re.test(w)).length]));
    const label = tagsOf(t.label);
    const score = want.reduce((s, k) => s + (counts[k] ?? 0) + (label.includes(k) ? 5 : 0), 0) / Math.sqrt(words.length + 1);
    if (score > top) { top = score; best = t.head; }
  }
  return best;
}

export const tidyName = (s: string) => s.trim().replace(/\s+/g, " ").replace(/(^|[\s'-])(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
export const tidyRole = (s: string) => { const r = s.trim().replace(/\s+/g, " "); return r ? r[0].toUpperCase() + r.slice(1) : r; };
