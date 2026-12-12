import { timingSafeEqual } from "crypto";
import { handle } from "@/lib/mcp";

export const maxDuration = 60;

// MCP over Streamable HTTP, stateless: POST one JSON-RPC message, get JSON back.
// Set MCP_TOKEN to require `Authorization: Bearer <token>` (do this anywhere public).
function authorized(req: Request) {
  const want = process.env.MCP_TOKEN;
  if (!want) return true;
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(got), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unauthorized" } }, { status: 401 });
  let m: unknown;
  try { m = await req.json(); } catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 }); }
  if (!m || typeof m !== "object" || Array.isArray(m) || typeof (m as { method?: unknown }).method !== "string")
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } }, { status: 400 });
  const res = await handle(m as Parameters<typeof handle>[0]);
  return res ? Response.json(res) : new Response(null, { status: 202 });
}

// No server-initiated stream: this server never sends requests to the client.
export const GET = () => new Response(null, { status: 405, headers: { allow: "POST" } });
