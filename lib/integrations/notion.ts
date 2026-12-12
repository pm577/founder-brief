import type { Channel } from "./types";
import { issueMarkdown } from "./render";
import { toOutbox } from "./outbox";

// Archives each issue, with its "what changed and why" list, as a child page
// under one Notion page. Uses the API's markdown body (Notion-Version 2026-03-11).
const VERSION = "2026-03-11";

export const notion: Channel = {
  id: "notion",
  label: "Notion archive",
  needs: ["NOTION_TOKEN", "NOTION_PARENT_PAGE_ID"],
  configured: () => !!(process.env.NOTION_TOKEN && process.env.NOTION_PARENT_PAGE_ID),
  async deliver(f, is, { dry }) {
    const payload = {
      parent: { page_id: process.env.NOTION_PARENT_PAGE_ID ?? "<NOTION_PARENT_PAGE_ID>" },
      properties: { title: { title: [{ text: { content: `Founder brief #${is.no}${f.name ? ` · ${f.name}` : ""} · ${is.at.slice(0, 10)}` } }] } },
      markdown: issueMarkdown(f, is),
    };
    if (dry || !this.configured()) {
      const file = await toOutbox("notion", f.id, payload);
      return { channel: "notion", mode: "dry-run", ok: true, detail: file ? `Not sent. Payload written to ${file}` : "Not sent (dry run).", preview: payload };
    }
    const r = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.NOTION_TOKEN}`, "notion-version": VERSION, "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await r.json().catch(() => ({}))) as { url?: string; message?: string };
    return { channel: "notion", mode: "live", ok: r.ok, detail: r.ok ? `Archived: ${body.url ?? "page created"}` : `Notion said ${r.status}: ${body.message ?? ""}`.slice(0, 240) };
  },
};
