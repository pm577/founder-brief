import { getFounder, saveFounder } from "@/lib/store";
import { delegate, type TeamFounder } from "@/lib/team";
import { postNote } from "@/lib/slackRoute";

// The Slack buttons land here (link buttons, so no public URL is needed):
// Interesting / Not interesting post a short note back to Slack; Send to {owner}
// routes the card like the website does, which posts the hand-off to Slack.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const page = (msg: string, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relay</title>
<body style="font:18px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;background:#111;color:#eee">
<div style="max-width:32em;padding:24px;text-align:center"><p style="font-size:22px;margin:0 0 8px">${esc(msg)}</p><p style="color:#999;margin:0">Done. You can go back to Slack.</p></div>`,
  { status, headers: { "content-type": "text/html; charset=utf-8" } });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id, q = new URL(req.url).searchParams;
  const issue = Number(q.get("issue")), idx = Number(q.get("idx")), act = q.get("do"), to = q.get("to") ?? undefined;
  if (!/^[0-9a-f-]{36}$/.test(id) || !Number.isInteger(issue) || !Number.isInteger(idx) || !["yes", "no", "send"].includes(act ?? "")) return page("That link is broken.", 400);
  const f = (await getFounder(id)) as TeamFounder | null;
  const it = f?.issues.find((x) => x.no === issue)?.items[idx];
  if (!f || !it) return page("Couldn't find that item.", 404);
  const who = f.name?.split(" ")[0] || "The founder";
  if (act === "send") {
    try {
      const out = await delegate(f, issue, [{ idx, to }]);
      await saveFounder(f);
      const m = f.team?.find((x) => x.id === to);
      return page(`Sent to ${m?.name ?? "the owner"}${(out as { skipped?: string[] }).skipped?.length ? " (already had it)" : ""}. It's in Slack.`);
    } catch (e) { return page(`Couldn't send: ${(e as Error).message}`, 500); }
  }
  await postNote(act === "yes" ? `:+1: ${who} marked “${it.title}” interesting. Relay will bring more like it.` : `:wave: ${who} marked “${it.title}” not interesting. Fewer like that next month.`);
  return page(act === "yes" ? "Marked interesting. Relay will bring more like it." : "Marked not interesting. Fewer like that next month.");
}
