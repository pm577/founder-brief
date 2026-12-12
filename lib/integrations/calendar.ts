import type { Founder } from "../profile";
import { DEFAULTS, keywordRule } from "./rules";
import type { Proposal, Source } from "./types";

// Google Calendar via the calendar's secret iCal address (Settings > your
// calendar > "Secret address in iCal format"). No OAuth, read-only.
// Event titles are matched against fixed keyword lists and never stored:
// a change's reason names the keyword and the count, not the meeting.

const HORIZON_DAYS = 14;

export type CalEvent = { summary: string; start: Date };

// Minimal RFC 5545 reader: unfolds lines, reads SUMMARY and DTSTART of VEVENTs.
// Recurring masters (RRULE) count once, at their first date only.
export function parseIcs(ics: string): CalEvent[] {
  const lines = ics.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const out: CalEvent[] = [];
  let cur: Partial<CalEvent> | null = null;
  for (const l of lines) {
    if (l === "BEGIN:VEVENT") cur = {};
    else if (l === "END:VEVENT") { if (cur?.summary && cur.start) out.push(cur as CalEvent); cur = null; }
    else if (cur) {
      const i = l.indexOf(":"); if (i < 0) continue;
      const key = l.slice(0, i).split(";")[0], val = l.slice(i + 1);
      if (key === "SUMMARY") cur.summary = val.replace(/\\([,;\\])/g, "$1").replace(/\\n/gi, " ");
      if (key === "DTSTART") {
        const m = val.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
        if (m) cur.start = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)));
      }
    }
  }
  return out;
}

// Deterministic: same calendar, same profile, same events.
export function propose(f: Founder, events: CalEvent[], now = new Date()) {
  const until = now.getTime() + HORIZON_DAYS * 864e5;
  const upcoming = events.filter((e) => e.start.getTime() >= now.getTime() - 864e5 && e.start.getTime() <= until);
  const r = keywordRule(f, upcoming.map((e) => e.summary), { ...DEFAULTS, unit: ["event", "events"], where: `in your calendar for the next ${HORIZON_DAYS} days` });
  return { events: r.events, notes: [`${upcoming.length} calendar events in the next ${HORIZON_DAYS} days`, ...r.notes] };
}

// A demo week, dated relative to now, for when no calendar is connected.
export function sampleEvents(now = new Date()): CalEvent[] {
  const d = (days: number) => new Date(now.getTime() + days * 864e5);
  return [
    { summary: "Pitch practice with angel investor", start: d(1) },
    { summary: "Seed round: call with VC partner", start: d(3) },
    { summary: "Investor update prep", start: d(5) },
    { summary: "Interview: founding engineer candidate", start: d(2) },
    { summary: "Interview: design candidate", start: d(4) },
    { summary: "Team retro", start: d(6) },
  ];
}

export const calendar: Source = {
  id: "calendar",
  label: "Google Calendar",
  needs: ["GCAL_ICS_URL"],
  configured: () => !!process.env.GCAL_ICS_URL,
  async propose(f, { sample, now = new Date() }): Promise<Proposal> {
    if (sample || !this.configured()) return { source: "calendar", mode: "sample", ...propose(f, sampleEvents(now), now) };
    const r = await fetch(process.env.GCAL_ICS_URL!, { cache: "no-store" });
    if (!r.ok) throw new Error(`Calendar feed returned ${r.status}`);
    return { source: "calendar", mode: "live", ...propose(f, parseIcs(await r.text()), now) };
  },
};
export { KEYWORDS } from "./rules"; // kept for callers that imported it from here
