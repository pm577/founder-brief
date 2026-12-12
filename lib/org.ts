// TheAgentCompany's org chart: a fictional B2B SaaS HR-tech startup (35 people
// incl. the founder; people-science assessments for hiring and teams). The
// five demo people keep their ids, names and roles (Ali CTO, Sara CFO, Jonas
// GTM, Mia website lead, Noah product designer), so cards and routes made with
// SAMPLE_TEAM / DEMO_PEOPLE land on the same node. Pure data: safe to import
// from client components. example.com never receives mail.
import type { TopicKey } from "./profile";
import type { Teammate } from "./team";

export type Dept = "eng" | "product" | "science" | "gtm" | "ops";
export type OrgPerson = {
  id: string; name: string; role: string; dept: Dept | "ceo";
  manager: string | null; // id of their manager; null only for the founder
  topics: TopicKey[]; focus: string[];
};

export const FOUNDER_ID = "you";
export const DEPTS: { id: Dept; label: string; lead: string }[] = [
  { id: "eng", label: "Engineering", lead: "ali" },
  { id: "product", label: "Product & design", lead: "clara" },
  { id: "science", label: "People science", lead: "ingrid" },
  { id: "gtm", label: "Go-to-market", lead: "jonas" },
  { id: "ops", label: "Finance & ops", lead: "sara" },
];

const p = (id: string, name: string, role: string, dept: OrgPerson["dept"], manager: string | null, topics: TopicKey[], focus: string[]): OrgPerson =>
  ({ id, name, role, dept, manager, topics, focus });

export const ORG: OrgPerson[] = [
  p("you", "You", "Founder & CEO", "ceo", null, ["ai_ceo", "leadership", "fundraising"], ["strategy", "board", "hiring"]),

  p("ali", "Ali Rahimi", "CTO", "eng", "you", ["ai", "pmf", "ai_eng", "ainews"], ["AI agents", "support tickets", "automation", "infrastructure", "triage"]),
  p("lea", "Lea Nygaard", "Engineering manager, platform", "eng", "ali", ["ai_eng"], ["platform", "APIs", "reliability"]),
  p("oskar", "Oskar Friis", "Backend engineer", "eng", "lea", ["ai_eng"], ["backend", "databases", "integrations"]),
  p("freja", "Freja Kjær", "Integrations engineer", "eng", "lea", ["ai_eng", "ai_mcp"], ["HRIS and ATS connectors", "MCP servers", "webhooks"]),
  p("emil", "Emil Sand", "Infrastructure engineer", "eng", "lea", ["ai_eng"], ["cloud", "observability", "SOC 2"]),
  p("tobias", "Tobias Lund", "Engineering manager, AI", "eng", "ali", ["ai_eng", "ai_repo"], ["AI agents", "evals", "scoring engine"]),
  p("ida", "Ida Vestergaard", "ML engineer", "eng", "tobias", ["ai_repo", "ai_eng"], ["evals", "fine-tuning", "prompting"]),
  p("karl", "Karl Holt", "Data engineer", "eng", "tobias", ["ai_repo"], ["pipelines", "people analytics", "retrieval"]),
  p("nora", "Nora Bach", "AI security engineer", "eng", "tobias", ["ai_repo"], ["prompt injection", "red teaming", "security"]),
  p("maja", "Maja Krogh", "QA engineer", "eng", "ali", ["ai_eng"], ["testing", "release", "regressions"]),

  p("clara", "Clara Winther", "Head of product", "product", "you", ["pmf"], ["roadmap", "discovery", "pilots"]),
  p("noah", "Noah Dahl", "Product designer", "product", "clara", [], ["design system", "UI components", "prototypes", "onboarding flow"]),
  p("asta", "Asta Møller", "Product designer", "product", "clara", [], ["dashboards", "UX", "figma"]),
  p("viktor", "Viktor Lau", "Product manager", "product", "clara", ["pmf"], ["specs", "people analytics dashboards", "pilots"]),
  p("selma", "Selma Juhl", "UX researcher", "product", "clara", ["pmf"], ["HR buyer interviews", "usability", "insights"]),

  p("ingrid", "Ingrid Falk", "Head of people science", "science", "you", ["pmf"], ["IO psychology", "validity", "assessment design"]),
  p("rasmus", "Rasmus Kjeldsen", "Psychometrician", "science", "ingrid", ["ai_repo"], ["IRT", "item calibration", "norms"]),
  p("yasmin", "Yasmin Haddad", "Assessment scientist", "science", "ingrid", [], ["adverse impact", "fairness audits", "EU AI Act"]),

  p("jonas", "Jonas Berg", "Go-to-market lead", "gtm", "you", ["gtm", "pricing", "ai_gtm"], ["outbound", "pricing page", "packaging", "pipeline", "sequence"]),
  p("mia", "Mia Holm", "Website lead", "gtm", "jonas", ["ai_gtm"], ["website", "landing pages", "visitor questions", "conversion"]),
  p("alma", "Alma Dam", "Content marketer", "gtm", "mia", ["ai_gtm"], ["content", "SEO", "newsletter"]),
  p("magnus", "Magnus Toft", "Head of sales", "gtm", "jonas", ["gtm"], ["enterprise deals", "pipeline", "forecast"]),
  p("ellen", "Ellen Brix", "Account executive", "gtm", "magnus", ["gtm"], ["demos", "proposals", "closing"]),
  p("felix", "Felix Ravn", "Account executive", "gtm", "magnus", ["gtm"], ["demos", "pilots", "procurement"]),
  p("liv", "Liv Hald", "SDR", "gtm", "magnus", ["gtm", "ai_gtm"], ["outbound", "sequence", "prospecting"]),
  p("anton", "Anton Krag", "Head of customer success", "gtm", "jonas", ["gtm"], ["renewals", "churn", "HR admin training"]),
  p("sofie", "Sofie Lykke", "Customer success manager", "gtm", "anton", ["ai_gtm"], ["support tickets", "help center", "QBRs"]),
  p("hugo", "Hugo Storm", "Implementation lead", "gtm", "anton", ["ai_mcp"], ["HRIS rollout", "security reviews", "pilot setup"]),
  p("pernille", "Pernille Ross", "Implementation consultant", "gtm", "hugo", [], ["data migration", "SSO", "admin setup"]),

  p("sara", "Sara Lind", "CFO", "ops", "you", ["ops", "fundraising", "ai_fin"], ["runway", "board reporting", "investor updates", "metrics", "burn"]),
  p("ella", "Ella Skov", "Finance manager", "ops", "sara", ["ai_fin", "ops"], ["bookkeeping", "invoicing", "forecast"]),
  p("johan", "Johan Mark", "People & ops lead", "ops", "sara", ["hiring", "leadership"], ["onboarding", "payroll", "tools"]),
  p("agnes", "Agnes Bro", "Recruiter", "ops", "johan", ["hiring"], ["sourcing", "interviews", "employer brand"]),
  p("laura", "Laura Ebbe", "Legal & compliance", "ops", "sara", ["ops"], ["DPAs", "GDPR", "candidate data"]),
];

export const byId = new Map(ORG.map((x) => [x.id, x]));
export const reportsOf = (id: string) => ORG.filter((x) => x.manager === id);

// The chain of command from the founder down to `id`, inclusive: ["you", "ali", "tobias", "nora"].
export function orgPath(id: string): string[] {
  const out: string[] = [];
  for (let x = byId.get(id); x; x = x.manager ? byId.get(x.manager) : undefined) out.unshift(x.id);
  return out[0] === FOUNDER_ID ? out : [];
}

// Everyone except the founder, in the Teammate shape the delegation router
// (suggest/route in lib/team.ts) scores, so a founder can route to the whole org.
export const orgTeam = (): Teammate[] => ORG.filter((x) => x.id !== FOUNDER_ID).map((x) => ({
  id: x.id, name: x.name, role: x.role, email: `${x.id}@example.com`, url: null,
  topics: [...x.topics], focus: [...x.focus], footprint: [], sample: true,
}));
