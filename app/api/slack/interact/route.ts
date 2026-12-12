import { after } from "next/server";
import { answerCard, cards, worthSwitching, type CardFounder } from "@/lib/cards";
import { briefMessage, reportMessage, respond, verifySlack } from "@/lib/slackbot";
import { getFounder, saveFounder } from "@/lib/store";

export const maxDuration = 60;

// Slack interactivity endpoint (buttons on the launch cards). Slack wants a 200
// within 3 seconds, so the work runs in after() and the message is updated
// through the response_url Slack sent with the click.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySlack(raw, req.headers.get("x-slack-request-timestamp"), req.headers.get("x-slack-signature"))) return new Response("bad signature", { status: 401 });
  let p: { type?: string; response_url?: string; actions?: { action_id: string; value: string }[] };
  try { p = JSON.parse(new URLSearchParams(raw).get("payload") ?? ""); } catch { return new Response("bad payload", { status: 400 }); }
  const act = p.type === "block_actions" ? p.actions?.[0] : undefined;
  if (!act || !["card_yes", "card_no", "card_why"].includes(act.action_id)) return new Response(null, { status: 200 });
  let v: { f?: string; c?: string };
  try { v = JSON.parse(act.value); } catch { return new Response("bad value", { status: 400 }); }
  const id = String(v.f ?? ""), card = String(v.c ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^\d+-\d+$/.test(card)) return new Response("bad value", { status: 400 });
  after(async () => {
    const f = (await getFounder(id)) as CardFounder | null;
    if (!f) return;
    try {
      if (act.action_id === "card_why") {
        await worthSwitching(f, card);
        await saveFounder(f);
        const c = cards(f).find((x) => x.id === card);
        if (c) await respond(p.response_url, reportMessage(c));
        return;
      }
      const r = await answerCard(f, card, act.action_id === "card_yes" ? "yes" : "no");
      if (!r.already) await saveFounder(f);
      await respond(p.response_url, { replace_original: true, ...briefMessage(f) });
    } catch (e) {
      console.error("slack action failed", e);
      await respond(p.response_url, { response_type: "ephemeral", replace_original: false, text: `That didn't work: ${(e as Error).message}` });
    }
  });
  return new Response(null, { status: 200 });
}
