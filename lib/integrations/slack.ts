import type { Channel } from "./types";
import { issueLink, voteLink } from "./render";
import { toOutbox } from "./outbox";

// Slack incoming webhook. Ratings are plain links to /api/f, the same one-click
// links as the email, so no Slack app interactivity endpoint is needed.
const mrk = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const slack: Channel = {
  id: "slack",
  label: "Slack",
  needs: ["SLACK_WEBHOOK_URL"],
  configured: () => !!process.env.SLACK_WEBHOOK_URL,
  async deliver(f, is, { dry }) {
    const blocks: unknown[] = [
      { type: "header", text: { type: "plain_text", text: `Founder brief #${is.no}` } },
    ];
    is.items.forEach((a, i) => {
      blocks.push(
        { type: "section", text: { type: "mrkdwn", text: `*<${a.url}|${mrk(a.title)}>*\n${mrk(a.take)}` } },
        { type: "context", elements: [{ type: "mrkdwn", text: `${mrk(a.topicLabel)} · ${mrk(a.domain)} · <${voteLink(f, is, i, "up")}|Useful> · <${voteLink(f, is, i, "more")}|More like this> · <${voteLink(f, is, i, "down")}|Not for me>` }] },
      );
    });
    if (is.events.length) {
      blocks.push({ type: "divider" }, { type: "section", text: { type: "mrkdwn", text: "*What changed and why*\n" + is.events.slice(0, 12).map((e) => `• ${mrk(e.field)}: ${mrk(e.before || "∅")} → ${mrk(e.after)}. _${mrk(e.why)}_`).join("\n") } });
    }
    blocks.push({ type: "section", text: { type: "mrkdwn", text: `<${issueLink(f)}|Open the issue to add reasons and build the next one>` } });
    const payload = { text: `Founder brief #${is.no}: ${is.items.length} items`, blocks: blocks.slice(0, 50), unfurl_links: false };

    if (dry || !this.configured()) {
      const file = await toOutbox("slack", f.id, payload);
      return { channel: "slack", mode: "dry-run", ok: true, detail: file ? `Not sent. Payload written to ${file}` : "Not sent (dry run).", preview: payload };
    }
    const r = await fetch(process.env.SLACK_WEBHOOK_URL!, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const body = await r.text();
    return { channel: "slack", mode: "live", ok: r.ok, detail: r.ok ? "Posted to Slack" : `Slack said ${r.status}: ${body.slice(0, 200)}` };
  },
};
