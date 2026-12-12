// Slack bot: the brief as a colleague in the team's Slack. Each AI launch is a
// Block Kit card with a worth-switching report and Yes / No buttons; Yes sends
// it to the teammate it belongs to. Needs a Slack app (slack-manifest.yml) with
// SLACK_BOT_TOKEN, SLACK_CHANNEL and SLACK_SIGNING_SECRET. Without the token,
// postBrief writes the exact chat.postMessage payload to data/outbox/.
import { createHmac, timingSafeEqual } from "crypto";
import { cards, type Card, type CardFounder } from "./cards";
import { appUrl } from "./integrations/render";
import { toOutbox } from "./integrations/outbox";

const mrk = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dots = (n: number) => "●".repeat(n) + "○".repeat(5 - n);
const VERDICT = { switch: "Worth switching", pilot: "Pilot it first", wait: "Not yet" } as const;
const first = (s: string) => s.split(" ")[0];

export function cardBlocks(f: CardFounder, c: Card): unknown[] {
  const w = c.worthSwitching;
  const value = JSON.stringify({ f: f.id, c: c.id });
  const blocks: unknown[] = [
    { type: "section", block_id: `card-${c.id}`, text: { type: "mrkdwn", text: `*<${c.url}|${mrk(c.title)}>*\n${mrk(c.take)}` } },
    { type: "context", elements: [{ type: "mrkdwn", text: `${mrk(c.source)}${c.date ? " · " + c.date.slice(0, 10) : ""}${c.goesTo ? ` · Goes to *${mrk(c.goesTo.name)}* (${mrk(c.goesTo.role)}): ${mrk(c.goesTo.why)}` : ""}` }] },
    { type: "section", text: { type: "mrkdwn", text: `*${VERDICT[w.verdict]}.* ${mrk(w.summary)}` } },
    { type: "context", elements: [{ type: "mrkdwn", text: w.dims.map((d) => `${d.label} ${dots(d.score)}`).join("   ") }] },
  ];
  if (c.decision) {
    const to = c.decision.to && f.team?.find((m) => m.id === c.decision!.to);
    blocks.push({ type: "context", elements: [{ type: "mrkdwn", text: c.decision.answer === "yes" ? `✅ Yes. Sent to *${mrk(to ? to.name : c.decision.to ?? "the team")}*${c.decision.delivery?.startsWith("Dry run") ? " (dry run, nothing emailed)" : ""}.` : "✖️ No. Nothing sent." }] });
  } else {
    blocks.push({ type: "actions", block_id: `act-${c.id}`, elements: [
      { type: "button", style: "primary", action_id: "card_yes", value, text: { type: "plain_text", text: c.goesTo ? `Yes, send to ${first(c.goesTo.name)}` : "Yes" } },
      { type: "button", action_id: "card_no", value, text: { type: "plain_text", text: "No" } },
      { type: "button", action_id: "card_why", value, text: { type: "plain_text", text: "Why switch?" } },
    ] });
  }
  return blocks;
}

export function briefMessage(f: CardFounder, cs = cards(f)) {
  const open = cs.filter((c) => !c.decision).length;
  const blocks: unknown[] = [
    { type: "header", text: { type: "plain_text", text: `AI launches this week: ${cs.length}` } },
    { type: "context", elements: [{ type: "mrkdwn", text: `${open} waiting for your Yes or No. Yes sends it to the person it's for. <${appUrl()}/f/${f.id}|Open the brief>` }] },
  ];
  for (const c of cs) blocks.push({ type: "divider" }, ...cardBlocks(f, c));
  return { text: `AI launches this week: ${cs.length}, ${open} waiting for you`, blocks: blocks.slice(0, 50), unfurl_links: false, unfurl_media: false };
}

// The full report, for the "Why switch?" button (ephemeral, only the CEO sees it).
export function reportMessage(c: Card) {
  const w = c.worthSwitching;
  return { response_type: "ephemeral", replace_original: false, text: `Worth switching? ${c.title}`, blocks: [
    { type: "section", text: { type: "mrkdwn", text: `*Is it worth switching? ${mrk(c.title)}*\n*${VERDICT[w.verdict]}.* ${mrk(w.summary)}` } },
    ...w.dims.map((d) => ({ type: "section", text: { type: "mrkdwn", text: `*${d.label}* ${dots(d.score)}\n${mrk(d.note)}` } })),
    { type: "context", elements: [{ type: "mrkdwn", text: w.replaces ? `Compared with ${mrk(w.replaces)}, which you use today.` : "Nothing you use today does this." }] },
  ] };
}

export async function postBrief(f: CardFounder, { dry = false } = {}) {
  const msg = briefMessage(f);
  const token = process.env.SLACK_BOT_TOKEN, channel = process.env.SLACK_CHANNEL;
  const payload = { channel: channel || "(SLACK_CHANNEL)", ...msg };
  if (dry || !token || !channel) {
    const file = await toOutbox("slackbot", f.id, payload);
    return { mode: "dry-run", ok: true, detail: file ? `Not sent. Payload written to ${file}` : "Not sent (dry run).", preview: payload };
  }
  const r = await fetch("https://slack.com/api/chat.postMessage", { method: "POST", headers: { "content-type": "application/json; charset=utf-8", authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
  const j = (await r.json()) as { ok: boolean; error?: string; ts?: string };
  return { mode: "live", ok: j.ok, detail: j.ok ? `Posted to ${channel}` : `Slack said ${j.error}` };
}

// Slack request signing (v0): HMAC-SHA256 of "v0:{timestamp}:{raw body}", 5-minute window.
export function verifySlack(raw: string, ts: string | null, sig: string | null, now = Date.now()) {
  const secret = process.env.SLACK_SIGNING_SECRET;
  if (!secret || !ts || !sig || Math.abs(now / 1000 - Number(ts)) > 300) return false;
  const want = "v0=" + createHmac("sha256", secret).update(`v0:${ts}:${raw}`).digest("hex");
  const a = Buffer.from(sig), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Slack only accepts follow-ups on its own response URLs; never post elsewhere.
export async function respond(url: unknown, body: unknown) {
  if (typeof url !== "string" || !url.startsWith("https://hooks.slack.com/")) return false;
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return r.ok;
}
