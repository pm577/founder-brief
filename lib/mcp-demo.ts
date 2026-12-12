// The Contoso Robotics stage demo as MCP tools: Alex Morgan's (Contoso Robotics CEO) brief, served
// straight from lib/demo-stage.ts so Claude Desktop shows the same cards as /go.
// Used when no founder is set (no founder_id, no MCP_FOUNDER_ID). Delegations are
// kept in memory for the demo and never email anyone.
import { STAGE, STAGE_ITEMS, STAGE_ORG } from "./demo-stage";
import { FOUNDER_ID } from "./org";

const person = (id: string) => STAGE_ORG.find((p) => p.id === id);
const short = (id: string) => person(id)?.name.split(" ")[0] ?? id;
const sent = new Map<string, { to: string[]; at: string; note?: string }>();

export const demoCards = () => STAGE_ITEMS.map((x, i) => {
  const owner = person(x.to);
  const d = sent.get(`q${i + 1}`);
  return {
    id: `q${i + 1}`, rank: i + 1, topic: x.topicLabel, title: x.title,
    from_your_world: { source: x.basis.source, ...("channel" in x.basis && x.basis.channel ? { channel: x.basis.channel } : {}), from: x.basis.from, date: x.basis.date, quote: x.basis.quote },
    what_changed: x.take, why_it_matters: x.why, impact: x.target?.text ?? null, next_step: x.use,
    suggested_owner: owner ? { id: owner.id, name: owner.name, role: owner.role, works_on: owner.works } : null,
    action: owner ? `Send to ${short(owner.id)}` : null,
    link: x.url, published: x.date,
    status: d ? `Sent to ${d.to.map(short).join(", ")}` : "open",
  };
});

export const demoTeam = () => STAGE_ORG.filter((p) => p.id !== FOUNDER_ID).map((p) => ({
  id: p.id, name: p.name, role: p.role, reports_to: p.manager === FOUNDER_ID ? "Alex Morgan" : person(p.manager ?? "")?.name ?? null, works_on: p.works, focus: p.focus,
}));

// Accepts a person id ("kai"), a full name or a first name, case-insensitive.
export function findPerson(q: string) {
  const s = q.trim().toLowerCase();
  const team = STAGE_ORG.filter((p) => p.id !== FOUNDER_ID);
  return team.find((p) => p.id === s) ?? team.find((p) => p.name.toLowerCase() === s) ?? team.find((p) => p.name.toLowerCase().split(" ")[0] === s) ?? team.find((p) => p.name.toLowerCase().includes(s));
}

export function demoDelegate(cardId: string, to: string[] | undefined, note?: string) {
  const cs = demoCards();
  const c = cs.find((x) => x.id === cardId || String(x.rank) === cardId);
  if (!c) throw new Error(`Unknown card ${cardId}; card ids are q1 to q${cs.length}`);
  const want = to?.length ? to : c.suggested_owner ? [c.suggested_owner.id] : [];
  const people = want.map((t) => { const p = findPerson(t); if (!p) throw new Error(`No one called "${t}" on the team; call list_team`); return p; });
  sent.set(c.id, { to: people.map((p) => p.id), at: new Date().toISOString(), note });
  return {
    card_id: c.id, title: c.title,
    sent_to: people.map((p) => ({ name: p.name, role: p.role })),
    message: `${people.map((p) => p.name.split(" ")[0]).join(" and ")} ${people.length > 1 ? "get" : "gets"} the card with Alex's note${note ? `: "${note}"` : ""} and the next step: ${c.next_step}`,
    delivery: "Demo: recorded in Relay, nobody is emailed.",
  };
}

export const demoFounder = { name: STAGE.name, role: STAGE.founderRole, company: STAGE.company };
