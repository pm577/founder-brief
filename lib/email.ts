import { Resend } from "resend";
import type { Founder } from "./profile";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Each item gets one-click pulse links; a click records the vote and opens the
// issue page, where the founder can add reasons and build the next issue.
export async function sendIssue(f: Founder) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) throw new Error("Set RESEND_API_KEY and RESEND_FROM to send email.");
  if (!f.email) throw new Error("This founder has no email address.");
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const is = f.issues.at(-1)!;
  const link = (i: number, v: string) => `${base}/api/f?founder=${f.id}&issue=${is.no}&item=${i}&v=${v}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:620px;color:#0b1f4b">
<h1 style="font-size:24px">Your founder brief, issue ${is.no}</h1>
${is.items.map((a, i) => `<div style="border-top:1px solid #d9dfec;padding:14px 0">
<div style="font-size:12px;color:#e0115f;font-weight:700">${esc(a.topicLabel)}</div>
<a href="${esc(a.url)}" style="font-size:17px;font-weight:700;color:#0b1f4b">${esc(a.title)}</a>
<div style="font-size:13px;color:#53617f">${esc(a.domain)}</div>
<p style="margin:6px 0">${esc(a.take)}</p>
<a href="${link(i, "up")}">Useful</a> · <a href="${link(i, "more")}">More like this</a> · <a href="${link(i, "down")}">Not for me</a>
</div>`).join("")}
<p><a href="${base}/f/${f.id}">Open the issue to tell us what you want more of</a></p></div>`;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({ from: process.env.RESEND_FROM, to: f.email, subject: `Founder brief #${is.no}`, html });
  if (error) throw new Error(error.message);
}
