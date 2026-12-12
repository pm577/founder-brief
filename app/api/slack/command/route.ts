import { type CardFounder } from "@/lib/cards";
import { briefMessage, verifySlack } from "@/lib/slackbot";
import { getFounder } from "@/lib/store";

// Slash command `/brief [founder id]`: posts this week's launch cards in the
// channel. Without an id it uses SLACK_FOUNDER_ID (one company per Slack app).
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySlack(raw, req.headers.get("x-slack-request-timestamp"), req.headers.get("x-slack-signature"))) return new Response("bad signature", { status: 401 });
  const text = (new URLSearchParams(raw).get("text") ?? "").trim();
  const id = /^[0-9a-f-]{36}$/.test(text) ? text : process.env.SLACK_FOUNDER_ID ?? "";
  const f = /^[0-9a-f-]{36}$/.test(id) ? ((await getFounder(id)) as CardFounder | null) : null;
  if (!f) return Response.json({ response_type: "ephemeral", text: "No brief found. Use `/brief <founder id>` or set SLACK_FOUNDER_ID." });
  return Response.json({ response_type: "in_channel", ...briefMessage(f) });
}
