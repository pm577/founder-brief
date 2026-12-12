// One sentence for "where this came from", shared by Slack DM, delegation reasons and cards.
type B = { source: string; from: string; date: string; about: string; channel?: string };

export function basisWho(b: B): string {
  const f = b.from.replace(/\s*\(.*?\)\s*/g, " ").split(",")[0].trim();
  if (!f || /^sample message$/i.test(f)) return b.channel ? `in ${b.channel}` : "";
  if (/^[A-ZÆØÅ][\p{L}'-]+(\s[A-ZÆØÅ][\p{L}'-]+)+$/u.test(f) && !/\b(of|at)\b/.test(f)) return `from ${f.split(" ")[0]}`; // a person's name
  return `from the ${f.charAt(0).toLowerCase()}${f.slice(1)}`.replace(/^from the (ml|ceo|cto|cfo|vp)\b/i, (m, r) => `from the ${r.toUpperCase()}`);
}

export function basisLine(b: B): string {
  const kind = b.source === "Gmail" ? "an email" : b.source === "Discord" ? "a Discord message" : "a Slack message";
  return [kind, basisWho(b), `on ${b.date} about ${b.about}`].filter(Boolean).join(" ");
}
