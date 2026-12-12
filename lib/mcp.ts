// MCP server: the brief as tools any agent can call (Claude, Claude Code, or
// another company's agent). Stateless Streamable HTTP at /api/mcp: each POST is
// one JSON-RPC message, answered as plain JSON. No SDK needed for five tools.
import { answerCard, cards, worthSwitching, type CardFounder } from "./cards";
import { getFounder, saveFounder } from "./store";
import { demoCards, demoDelegate, demoFounder, demoTeam } from "./mcp-demo";

const PROTOCOL = "2025-06-18";
const founderArg = { founder_id: { type: "string", description: "Founder id. Optional when the server sets MCP_FOUNDER_ID." } };
const cardArg = { card_id: { type: "string", description: "Card id from get_brief, e.g. \"1-0\"." } };

export const TOOLS = [
  { name: "get_top3", title: "What should I know this week?",
    description: "The founder's top 3 cards this week: something from their own world (a customer, investor or team message), the outside change that answers it, why it matters, the impact, and the teammate it should go to. Call this first for 'what should I know', 'my brief', 'what's new this week'. Read-only.",
    inputSchema: { type: "object", properties: { ...founderArg, more: { type: "boolean", description: "Also return the cards after the top 3 (\"show more\")." } } },
    annotations: { readOnlyHint: true } },
  { name: "list_team", title: "List the team",
    description: "Everyone the founder can send a card to: name, role, who they report to and what they work on.",
    inputSchema: { type: "object", properties: { ...founderArg } },
    annotations: { readOnlyHint: true } },
  { name: "get_brief", title: "Get the launch brief",
    description: "This week's AI launch cards for the CEO: what launched, why it matters, the teammate it would go to and a worth-switching report (time to switch, ease for employees, context portability, significantly better, stays better). Read-only.",
    inputSchema: { type: "object", properties: { ...founderArg, open_only: { type: "boolean", description: "Only cards with no Yes/No yet." } } },
    annotations: { readOnlyHint: true } },
  { name: "answer_card", title: "Answer a card Yes or No",
    description: "Record the CEO's answer. yes delegates the launch to the suggested teammate (or `to`) and emails them; no records it and sends nothing. Each card can be answered once.",
    inputSchema: { type: "object", properties: { ...founderArg, ...cardArg, answer: { type: "string", enum: ["yes", "no"] }, to: { type: "string", description: "Teammate id from get_team, to override the suggestion." } }, required: ["card_id", "answer"] },
    annotations: { destructiveHint: false, idempotentHint: true } },
  { name: "delegate", title: "Delegate a card",
    description: "Send a card to a teammate (\"Yes, send to Kai\"). Without `to` it goes to the card's suggested owner. `to` takes a person id, full name or first name, or several separated by commas (\"Add other people\").",
    inputSchema: { type: "object", properties: { ...founderArg, ...cardArg, to: { type: "string", description: "Person id or name; comma-separate for several." }, note: { type: "string", description: "Optional line from the founder to go with it." } }, required: ["card_id"] },
    annotations: { destructiveHint: false, idempotentHint: true } },
  { name: "worth_switching", title: "Is it worth switching?",
    description: "A fuller worth-switching report for one card, written by Claude against the company's current tools, with a verdict: switch, pilot or wait.",
    inputSchema: { type: "object", properties: { ...founderArg, ...cardArg }, required: ["card_id"] },
    annotations: { readOnlyHint: true } },
  { name: "get_team", title: "Get the team",
    description: "The CEO's direct reports the brief delegates to, with the topics each one owns.",
    inputSchema: { type: "object", properties: { ...founderArg } },
    annotations: { readOnlyHint: true } },
] as const;

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };
const ok = (id: Rpc["id"], result: unknown) => ({ jsonrpc: "2.0", id, result });
const err = (id: Rpc["id"], code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
const out = (data: unknown, isError = false) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data, isError });

async function call(name: string, a: Record<string, unknown>) {
  if (!TOOLS.some((t) => t.name === name)) return null;
  const id = String(a.founder_id ?? process.env.MCP_FOUNDER_ID ?? "");
  if (!id || id === "stage") return demo(name, a);
  if (!/^[0-9a-f-]{36}$/.test(id)) return out({ error: "founder_id is required (or set MCP_FOUNDER_ID)" }, true);
  const f = (await getFounder(id)) as CardFounder | null;
  if (!f) return out({ error: "founder not found" }, true);
  const card = String(a.card_id ?? "");
  try {
    switch (name) {
      case "get_brief": {
        const cs = cards(f).filter((c) => !a.open_only || !c.decision);
        return out({ founder: f.name || null, issue: f.issues.at(-1)?.no ?? null, cards: cs });
      }
      case "get_top3": {
        const cs = cards(f);
        return out({ founder: f.name || null, cards: a.more ? cs : cs.slice(0, 3), more_available: a.more ? 0 : Math.max(0, cs.length - 3) });
      }
      case "get_team":
      case "list_team":
        return out({ team: (f.team ?? []).map((m) => ({ id: m.id, name: m.name, role: m.role, topics: m.topics })), note: f.team?.length ? undefined : "No team yet; the first Yes adds the sample team." });
      case "worth_switching": {
        const r = await worthSwitching(f, card);
        if (r.source === "claude") await saveFounder(f);
        return out({ card_id: card, ...r });
      }
      case "answer_card":
      case "delegate": {
        const ans = name === "delegate" ? "yes" : a.answer;
        if (ans !== "yes" && ans !== "no") return out({ error: "answer must be yes or no" }, true);
        const r = await answerCard(f, card, ans, typeof a.to === "string" ? a.to : undefined);
        if (!r.already) await saveFounder(f);
        return out(r);
      }
    }
    return null;
  } catch (e) { return out({ error: (e as Error).message }, true); }
}

// No founder set: Alex Morgan's Contoso Robotics brief from the stage demo.
function demo(name: string, a: Record<string, unknown>) {
  const card = String(a.card_id ?? "");
  const to = typeof a.to === "string" && a.to.trim() ? a.to.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
  try {
    switch (name) {
      case "get_top3": {
        const cs = demoCards();
        return out({ founder: demoFounder, week: "8 to 12 Dec 2026", cards: a.more ? cs : cs.slice(0, 3), more_available: a.more ? 0 : cs.length - 3 });
      }
      case "get_brief": {
        const cs = demoCards().filter((c) => !a.open_only || c.status === "open");
        return out({ founder: demoFounder, cards: cs });
      }
      case "get_team": case "list_team": return out({ founder: demoFounder, team: demoTeam() });
      case "delegate": return out(demoDelegate(card, to, typeof a.note === "string" ? a.note : undefined));
      case "answer_card":
        if (a.answer === "yes") return out(demoDelegate(card, to));
        if (a.answer === "no") return out({ card_id: card, recorded: "Not interesting. Relay shows fewer like it." });
        return out({ error: "answer must be yes or no" }, true);
      case "worth_switching": {
        const c = demoCards().find((x) => x.id === card);
        return c ? out({ card_id: c.id, impact: c.impact, next_step: c.next_step, owner: c.suggested_owner }) : out({ error: "unknown card" }, true);
      }
    }
  } catch (e) { return out({ error: (e as Error).message }, true); }
  return null;
}

// Returns null for notifications (HTTP 202, no body).
export async function handle(m: Rpc) {
  if (m.id === undefined || m.id === null) return null;
  switch (m.method) {
    case "initialize": {
      const v = String(m.params?.protocolVersion ?? PROTOCOL);
      return ok(m.id, { protocolVersion: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : PROTOCOL, capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "relay", version: "1.0.0" },
        instructions: "Relay is the founder's weekly brief. For 'what should I know this week' call get_top3 and show each card as: title, the message from their world it answers (quoted), why it matters, and 'Send to {first name}?'. When the founder says yes, call delegate with the card id (and `to` for someone else). list_team shows who can receive a card." });
    }
    case "ping": return ok(m.id, {});
    case "tools/list": return ok(m.id, { tools: TOOLS });
    case "tools/call": {
      const name = String(m.params?.name ?? "");
      const r = await call(name, (m.params?.arguments as Record<string, unknown>) ?? {});
      return r ? ok(m.id, r) : err(m.id, -32602, `Unknown tool: ${name}`);
    }
    default: return err(m.id, -32601, `Method not found: ${m.method}`);
  }
}
