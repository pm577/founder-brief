// Live demo hook: when the founder says Yes on the website (/go or /slack),
// the hand-off also lands in the real Slack channel as a short Relay message.
// Needs SLACK_BOT_TOKEN and SLACK_CHANNEL; without them it does nothing.
import { layerFor } from "./layers";
import { basisLine } from "./basis";

const mrk = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type R = { title: string; url: string; take?: string; topicLabel?: string; why: string; issue?: number; idx?: number };
type M = { name: string; role?: string };

// The website's choices, in Slack: Interesting / Not interesting / Send to {owner} / Send to other people.
// Link buttons open the Relay site (APP_URL), which does the action and confirms it back in Slack.
// That works from localhost too, because Slack never has to reach the site.
const APP = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export function cardButtons(fid: string, issue: number, idx: number, owner?: { id: string; name: string } | null, forward = false) {
  const act = (d: string, to?: string) => `${APP()}/api/founders/${fid}/act?issue=${issue}&idx=${idx}&do=${d}${to ? `&to=${encodeURIComponent(to)}` : ""}`;
  const b = (text: string, url: string, style?: "primary" | "danger") => ({ type: "button", text: { type: "plain_text", text, emoji: true }, url, ...(style ? { style } : {}) });
  return { type: "actions", elements: [
    b("Interesting", act("yes"), owner ? undefined : "primary"),
    b("Not interesting", act("no")),
    ...(owner ? [b(`Send to ${owner.name.split(" ")[0]}`, act("send", owner.id), "primary")] : []),
    b(forward ? "Forward to someone" : owner ? "Send to other people" : "Send to people", `${APP()}/f/${fid}/go`),
  ] };
}

export async function postRoute(f: { id?: string; name?: string }, r: R, m: M): Promise<string> {
  const token = process.env.SLACK_BOT_TOKEN, channel = process.env.SLACK_CHANNEL;
  if (!token || !channel) return "Slack not set up";
  const who = f.name?.split(" ")[0] || "The founder";
  const to = `${m.name}${m.role ? `, ${m.role}` : ""}`;
  const link = /^https:\/\/[^|>\s]+$/.test(r.url) ? `<${r.url}|${mrk(r.title)}>` : mrk(r.title);
  const blocks = [
    { type: "section", text: { type: "mrkdwn", text: `:incoming_envelope: *${mrk(who)} sent this to ${mrk(to)}*${r.topicLabel ? `\n_${mrk(r.topicLabel)}_` : ""}` } },
    { type: "section", text: { type: "mrkdwn", text: `*${link}*${r.take ? `\n${mrk(r.take)}` : ""}` } },
    { type: "context", elements: [{ type: "mrkdwn", text: `Why ${mrk(m.name.split(" ")[0])}: ${mrk(r.why)} · Sent by Relay` }] },
    ...(f.id && r.issue !== undefined && r.idx !== undefined ? [cardButtons(f.id, r.issue, r.idx, null, true)] : []),
  ];
  try {
    const res = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8", authorization: `Bearer ${token}` },
      body: JSON.stringify({ channel, text: `${who} sent “${r.title}” to ${to}`, blocks, unfurl_links: false, unfurl_media: false }),
    });
    const j = (await res.json()) as { ok: boolean; error?: string };
    return j.ok ? "Posted to Slack" : `Slack said ${j.error}`;
  } catch (e) {
    return `Slack failed: ${(e as Error).message}`;
  }
}

// Urgent lane: strategic shifts (regulation, M&A, funding, competitors) are the
// founder's to know now. For the demo a button fires it; in the product it fires on its own.

type U = { title: string; url: string; topic: string; take?: string; value?: string; use?: string; why?: string[]; basis?: { source: string; from: string; date: string; about: string; channel?: string } };

export const isUrgent = (x: U) => layerFor(x).layer === "founder";

export async function postUrgent(f: { id?: string; name?: string }, x: U, at?: { issue: number; idx: number; owner?: { id: string; name: string } | null }): Promise<string> {
  const token = process.env.SLACK_BOT_TOKEN, channel = process.env.SLACK_CHANNEL;
  if (!token || !channel) return "Slack not set up";
  const user = process.env.SLACK_ALERT_USER?.trim();
  const who = user && /^[UW][A-Z0-9]+$/.test(user) ? `<@${user}>` : mrk(f.name?.split(" ")[0] || "founder");
  const link = /^https:\/\/[^|>\s]+$/.test(x.url) ? `<${x.url}|${mrk(x.title)}>` : mrk(x.title);
  const why = (x.why ?? []).slice(0, 2).map((w) => `• ${mrk(w)}`).join("\n");
  const decide = x.use ?? x.value ?? x.why?.[2];
  const blocks: unknown[] = [
    { type: "section", text: { type: "mrkdwn", text: `:rotating_light: *Urgent for ${who}*` } },
    { type: "section", text: { type: "mrkdwn", text: `*${link}*${why ? `\n${why}` : x.take ? `\n${mrk(x.take)}` : ""}` } },
    ...(decide ? [{ type: "section", text: { type: "mrkdwn", text: `*Decide:* ${mrk(decide)}` } }] : []),
    { type: "context", elements: [{ type: "mrkdwn", text: `${x.basis ? `Based on ${mrk(basisLine(x.basis))} · ` : ""}Sent by Relay` }] },
    ...(f.id && at ? [cardButtons(f.id, at.issue, at.idx, at.owner)] : []),
  ];
  // The mention also goes in `text`, which Slack uses for the push notification,
  // and the founder gets a direct message from Relay too: DMs notify by default.
  const text = `🚨 Urgent for ${who}: ${x.title}`;
  const post = (to: string) => fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8", authorization: `Bearer ${token}` },
    body: JSON.stringify({ channel: to, text, blocks, unfurl_links: false, unfurl_media: false }),
  }).then((r) => r.json() as Promise<{ ok: boolean; error?: string }>);
  try {
    const dmTo = user && /^[UW][A-Z0-9]+$/.test(user) ? user : null;
    const [ch, dm] = await Promise.all([post(channel), dmTo ? post(dmTo).catch(() => null) : Promise.resolve(null)]);
    if (!ch.ok) return `Slack said ${ch.error}`;
    return dm && !dm.ok ? `Posted to Slack (direct message failed: ${dm.error})` : "Posted to Slack";
  } catch (e) {
    return `Slack failed: ${(e as Error).message}`;
  }
}

// A one-line confirmation in the channel after a Slack button was used.
export async function postNote(text: string): Promise<string> {
  const token = process.env.SLACK_BOT_TOKEN, channel = process.env.SLACK_CHANNEL;
  if (!token || !channel) return "Slack not set up";
  try {
    const res = await fetch("https://slack.com/api/chat.postMessage", { method: "POST",
      headers: { "content-type": "application/json; charset=utf-8", authorization: `Bearer ${token}` },
      body: JSON.stringify({ channel, text, unfurl_links: false, unfurl_media: false }) });
    const j = (await res.json()) as { ok: boolean; error?: string };
    return j.ok ? "Posted to Slack" : `Slack said ${j.error}`;
  } catch (e) { return `Slack failed: ${(e as Error).message}`; }
}
