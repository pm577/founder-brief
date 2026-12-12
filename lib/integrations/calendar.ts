import { clamp, TOPICS, type Founder, type ProfileEvent, type TopicKey } from "../profile";
import type { Proposal, Source } from "./types";

// Google Calendar via the calendar's secret iCal address (Settings > your
// calendar > "Secret address in iCal format"). No OAuth, read-only.
// Event titles are matched against fixed keyword lists and never stored:
// a change's reason names the keyword and the count, not the meeting.

const HORIZON_DAYS = 14;
const STEP = 0.1, MAX_BOOST = 0.2, NEW_TOPIC_MIN = 2, NEW_TOPIC_WEIGHT = 0.55;

export const KEYWORDS: Record<TopicKey, RegExp> = {
  fundraising: /\b(investor|vc|angel|pitch|term sheet|fundrais\w*|seed|series [a-c]|cap table|due diligence)\b/i,
  hiring: /\b(interview|candidate|hiring|recruit\w*|onboarding|offer call)\b/i,
  pricing: /\b(pricing|packaging|price)\b/i,
  gtm: /\b(sales|demo|prospect|pipeline|discovery|customer call|outbound|lead)\b/i,
  pmf: /\b(user interview|customer interview|user test\w*|feedback session|churn|retention)\b/i,
  ai: /\b(AI|LLM|agent\w*|copilot|automation)\b/, // case-sensitive AI to avoid "said", "maid"
  ops: /\b(budget|runway|burn|board|accounting|finance|bookkeeping|audit)\b/i,
  leadership: /\b(1:1|one-on-one|offsite|all[- ]hands|retro|team lead|performance review)\b/i,
};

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
export function propose(f: Founder, events: CalEvent[], now = new Date()): { events: ProfileEvent[]; notes: string[] } {
  const until = now.getTime() + HORIZON_DAYS * 864e5;
  const upcoming = events.filter((e) => e.start.getTime() >= now.getTime() - 864e5 && e.start.getTime() <= until);
  const p = f.profile, log: ProfileEvent[] = [], notes = [`${upcoming.length} calendar events in the next ${HORIZON_DAYS} days`];
  for (const key of Object.keys(KEYWORDS) as TopicKey[]) {
    const hits = upcoming.map((e) => e.summary.match(KEYWORDS[key])?.[0]?.toLowerCase()).filter((x): x is string => !!x);
    if (!hits.length) continue;
    const words = [...new Set(hits)].slice(0, 3).map((w) => `“${w}”`).join(", ");
    const why = `Your calendar has ${hits.length} event${hits.length > 1 ? "s" : ""} in the next ${HORIZON_DAYS} days mentioning ${words}`;
    const t = p.topics.find((x) => x.id === key);
    if (t) {
      const before = t.weight; t.weight = clamp(t.weight + Math.min(MAX_BOOST, STEP * hits.length));
      if (t.weight !== before) log.push({ field: `${t.label} weight`, before: String(before), after: String(t.weight), why, topic: t.id, source: "rule" });
    } else if (hits.length >= NEW_TOPIC_MIN) {
      const [label, phrase] = TOPICS[key];
      p.topics.push({ id: key, label, phrase, weight: NEW_TOPIC_WEIGHT, mods: [], anchor: null });
      log.push({ field: "New topic", before: "", after: `${label} (${NEW_TOPIC_WEIGHT})`, why, topic: key, source: "rule" });
    } else notes.push(`${TOPICS[key][0]}: 1 matching event, not enough to add the topic`);
  }
  return { events: log, notes };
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
