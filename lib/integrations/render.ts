import type { Founder, Issue } from "../profile";

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const voteLink = (f: Founder, is: Issue, i: number, v: "up" | "more" | "down") =>
  `${appUrl()}/api/f?founder=${f.id}&issue=${is.no}&item=${i}&v=${v}`;
export const issueLink = (f: Founder) => `${appUrl()}/f/${f.id}`;

// Plain markdown of an issue: items, then what changed and why.
export function issueMarkdown(f: Founder, is: Issue) {
  const lines = [`Founder brief, issue ${is.no}${f.name ? ` for ${f.name}` : ""} (${is.at.slice(0, 10)})`, ""];
  is.items.forEach((a, i) => {
    lines.push(`## ${a.title}`, `${a.topicLabel} · ${a.domain}${a.date ? " · " + a.date.slice(0, 10) : ""}`, "", a.take, "", `[Read](${a.url}) · [Useful](${voteLink(f, is, i, "up")}) · [More like this](${voteLink(f, is, i, "more")}) · [Not for me](${voteLink(f, is, i, "down")})`, "");
  });
  if (is.events.length) {
    lines.push("## What changed since the last issue", "");
    for (const e of is.events) lines.push(`- **${e.field}**: ${e.before || "∅"} → ${e.after}. ${e.why}`);
    lines.push("");
  }
  lines.push(`[Open the issue and tell us what you want more of](${issueLink(f)})`);
  return lines.join("\n");
}
