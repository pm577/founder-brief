// Which layer of the org gets which kind of information. Deterministic, so
// every hand-off can say why it went where it went.
//   Founder     strategic shifts: regulation, competitor funding/M&A, platform shifts, anything over the € threshold
//   Team leads  tool and vendor decisions for their function, with the worth-switching report
//   Hands-on    repos, MCP servers, how-tos tied to that person's own Slack/Gmail problem; routed via their lead
// Escalation: a hands-on item that touches cost, security or customers is also shown to the person's lead.
import { byId, FOUNDER_ID, orgPath, type OrgPerson } from "./org";

export type Layer = "founder" | "lead" | "team";
export const EURO_THRESHOLD = 50_000;

export const LAYERS: { id: Layer; label: string; who: string; gets: string }[] = [
  { id: "founder", label: "Founder", who: "You", gets: "Strategic shifts: regulation, competitor funding and M&A, platform shifts, and anything worth more than €50k." },
  { id: "lead", label: "Team leads", who: "CTO, Head of product, Head of people science, Go-to-market lead, CFO", gets: "Tool and vendor decisions for their team, each with a worth-switching report." },
  { id: "team", label: "Hands-on", who: "Managers and specialists", gets: "Repos, MCP servers and how-tos tied to a problem they raised in Slack or Gmail. Sent through their lead; anything touching cost, security or customers is shown to the lead too." },
];

// Where a person sits: the founder, a direct report of the founder, or everyone below.
// `by` defaults to the demo org; pass orgOf(people).byId for a founder's own org.
export function layerOf(id: string, by: Map<string, OrgPerson> = byId): Layer {
  const p = by.get(id);
  return !p || id === FOUNDER_ID ? "founder" : p.manager === FOUNDER_ID ? "lead" : "team";
}

type Info = { topic: string; title?: string; take?: string; value?: string; why?: string[] };
const STRATEGIC = /\b(regulat|eu ai act|act\b|law|acqui|m&a|merger|raises?|raised|funding|series [a-d]|competitor|platform shift|deprecat)/i;
const HANDS_ON = new Set(["ai_repo", "ai_mcp", "ai_eng"]);
const text = (x: Info) => [x.title, x.take, x.value, ...(x.why ?? [])].filter(Boolean).join(" ");

// The largest euro amount mentioned (e.g. "€84k", "€1.2m", "€50,000").
export function euros(s: string): number {
  let max = 0;
  for (const m of s.matchAll(/€\s?(\d+(?:[.,]\d+)?)\s?(k|m|million)?/gi)) {
    const n = parseFloat(m[1].replace(",", m[2] ? "." : "")) * (m[2] ? (/^k$/i.test(m[2]) ? 1e3 : 1e6) : 1);
    if (n > max) max = n;
  }
  return max;
}

// Which layer an item is meant for.
export function layerFor(x: Info): { layer: Layer; why: string } {
  const t = text(x);
  if (x.topic === "ai_ceo" || x.topic === "fundraising" || (x.topic === "industry" && STRATEGIC.test(t))) return { layer: "founder", why: "strategic shift" };
  if (HANDS_ON.has(x.topic) || /\b(how[- ]to|tutorial|guide|repo|github)\b/i.test(t)) return { layer: "team", why: "hands-on: repo, MCP or how-to" };
  return { layer: "lead", why: "tool or vendor decision" };
}

// Hands-on items that affect cost, security or customers are also shown to the lead.
export function escalation(x: Info): string[] {
  const t = text(x), out: string[] = [];
  if (/€|\bcost|budget|spend|price|pricing/i.test(t)) out.push("cost");
  if (/secur|injection|leak|breach|pentest|gdpr|privacy/i.test(t)) out.push("security");
  if (/customer|prospect|pilot|deal|client|renewal|churn/i.test(t)) out.push("customers");
  return out;
}

// Who sees an item that went to `to`: the recipient, plus the lead when a hands-on item escalates,
// plus the founder when it crosses the € threshold.
export function audience(x: Info, to: string, pathOf: (id: string) => string[] = orgPath) {
  const l = layerFor(x), esc = l.layer === "team" ? escalation(x) : [];
  const lead = pathOf(to)[1];
  const cc: { id: string; why: string }[] = [];
  if (esc.length && lead && lead !== to) cc.push({ id: lead, why: `touches ${esc.join(", ")}` });
  const eur = euros(text(x));
  if (eur >= EURO_THRESHOLD && to !== FOUNDER_ID) cc.push({ id: FOUNDER_ID, why: `worth €${Math.round(eur / 1000)}k, over the €${EURO_THRESHOLD / 1000}k threshold` });
  return { ...l, escalated: esc, cc };
}
