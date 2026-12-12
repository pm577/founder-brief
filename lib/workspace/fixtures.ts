// A fake workspace for TheAgentCompany, the demo company. The founder is the
// CEO ("you"); the team matches SAMPLE_TEAM in lib/team.ts (Sara Lind CFO,
// Jonas Berg go-to-market, Ali Rahimi CTO), so tasks pulled from here can be
// delegated to them. Every date is relative to `now`, so the week is always
// this week. Each builder returns data in the shape of that product's real API,
// so the parsers in ./index.ts read fake and live responses the same way.
const ME = { name: "You", email: "you@theagentcompany.example", slack: "U00YOU", gh: "you-ceo" };
const TEAM = {
  sara: { name: "Sara Lind", email: "sara@example.com", slack: "U01SARA" },
  jonas: { name: "Jonas Berg", email: "jonas@example.com", slack: "U02JONAS" },
  ali: { name: "Ali Rahimi", email: "ali@example.com", slack: "U03ALI" },
};
export const COMPANY = "TheAgentCompany";
const day = (now: Date, d: number, h = 10) => { const x = new Date(now); x.setUTCDate(x.getUTCDate() + d); x.setUTCHours(h, 0, 0, 0); return x; };
const iso = (d: Date) => d.toISOString();

// Notion: POST /v1/data_sources/{id}/query
export const notion = (now: Date) => ({
  object: "list", has_more: false,
  results: [
    ["Finalise seed deck for the Northstar partner meeting", "In progress", 2],
    ["Decide pricing: per-seat or usage-based for the agent platform", "Not started", 4],
    ["Write the Q1 hiring plan: first sales hire vs second engineer", "Not started", 6],
    ["Send November investor update", "Done", -3],
  ].map(([t, s, d], i) => ({
    object: "page", id: `nt-${i}`,
    properties: {
      Name: { type: "title", title: [{ plain_text: t as string }] },
      Status: { type: "status", status: { name: s as string } },
      Due: { type: "date", date: { start: iso(day(now, d as number)).slice(0, 10) } },
      Owner: { type: "people", people: [{ name: ME.name }] },
    },
  })),
});

// Slack: conversations.history across the channels the founder is in.
export const slack = (now: Date) => ({
  ok: true,
  messages: [
    { channel: "#sales-marketing", user: TEAM.jonas.slack, name: TEAM.jonas.name, text: `<@${ME.slack}> can you sign off the new pricing page copy before Friday? Two prospects asked for usage-based pricing.`, ts: (day(now, -1, 9).getTime() / 1000).toFixed(6) },
    { channel: "DM", user: TEAM.sara.slack, name: TEAM.sara.name, text: `<@${ME.slack}> need your call this week: cut burn 15% or raise a bridge? Runway is 11 months at current spend.`, ts: (day(now, -1, 15).getTime() / 1000).toFixed(6) },
    { channel: "#project-ai", user: TEAM.ali.slack, name: TEAM.ali.name, text: `<@${ME.slack}> support tickets are up 3x since launch. Can we decide on triaging them with an AI agent before we hire?`, ts: (day(now, 0, 8).getTime() / 1000).toFixed(6) },
    { channel: "#general", user: TEAM.jonas.slack, name: TEAM.jonas.name, text: "Lunch at 12 anyone?", ts: (day(now, 0, 11).getTime() / 1000).toFixed(6) },
  ],
});

// Gmail: users.threads.list + threads.get (metadata format).
export const gmail = (now: Date) => ({
  threads: [
    { from: "Maya Ortiz <maya@northstar-vc.example>", subject: "Data room access before Thursday?", snippet: "Could you share the data room and your cohort retention numbers before our partner meeting?", d: -1, labels: ["INBOX", "UNREAD", "IMPORTANT"] },
    { from: "Priya Shah <priya.shah@example.com>", subject: "Founding AE offer: questions on commission", snippet: "Before I sign, could we go through the commission structure and the ramp period?", d: 0, labels: ["INBOX", "UNREAD"] },
    { from: "Acme Logistics <ops@acme-logistics.example>", subject: "Renewal: we'd like to discuss volume pricing", snippet: "Our usage doubled this quarter. Can we talk about volume pricing before renewal?", d: -2, labels: ["INBOX"] },
    { from: "SaaS Weekly <news@saasweekly.example>", subject: "This week in SaaS", snippet: "Top stories...", d: 0, labels: ["INBOX", "CATEGORY_PROMOTIONS"] },
  ].map((t, i) => ({
    id: `th-${i}`, snippet: t.snippet,
    messages: [{ id: `m-${i}`, labelIds: t.labels, internalDate: String(day(now, t.d, 7).getTime()),
      payload: { headers: [{ name: "From", value: t.from }, { name: "To", value: ME.email }, { name: "Subject", value: t.subject }, { name: "Date", value: day(now, t.d, 7).toUTCString() }] } }],
  })),
});

// Google Calendar: the secret iCal address (text/calendar).
export const calendarIcs = (now: Date) => {
  const ev: [string, number, number][] = [
    ["Customer call: Acme Logistics renewal", 1, 14], ["Pitch: Northstar Ventures partner meeting", 2, 15],
    ["Interview: founding AE candidate", 3, 10], ["Board prep with Sara", 4, 9], ["Lunch", 1, 12], ["Team retro", 5, 16],
  ];
  const fmt = (d: Date) => iso(d).replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//founder-brief//fake//EN",
    ...ev.flatMap(([s, d, h], i) => ["BEGIN:VEVENT", `UID:fake-${i}@theagentcompany.example`, `DTSTART:${fmt(day(now, d, h))}`, `DTEND:${fmt(day(now, d, h + 1))}`, `SUMMARY:${s}`, "END:VEVENT"]),
    "END:VCALENDAR"].join("\r\n");
};

// GitHub: GET /issues?filter=assigned
export const github = (now: Date) => [
  ["Usage-based billing: meter agent runs per workspace", ["billing", "pricing"], -4],
  ["Compare LLM inference cost per task across providers", ["ai", "infra"], -2],
  ["Agent triage for inbound support tickets (spike)", ["ai", "support"], -1],
].map(([t, labels, d], i) => ({
  number: 40 + i, title: t, state: "open", html_url: `https://github.com/${COMPANY}/agent-platform/issues/${40 + i}`,
  repository: { full_name: `${COMPANY}/agent-platform` }, assignee: { login: ME.gh },
  labels: (labels as string[]).map((name) => ({ name })), created_at: iso(day(now, d as number)),
}));

// Linear: GraphQL `issues(filter: { assignee: { isMe: { eq: true } } })`.
export const linear = (now: Date) => ({
  data: { issues: { nodes: [
    { identifier: "GTM-12", title: "Outbound sequence for mid-market logistics", dueDate: iso(day(now, 3)).slice(0, 10), state: { name: "Todo" }, assignee: { name: ME.name } },
    { identifier: "OPS-4", title: "Pick an accounting tool and move bookkeeping off spreadsheets", dueDate: iso(day(now, 5)).slice(0, 10), state: { name: "In Progress" }, assignee: { name: ME.name } },
    { identifier: "GTM-9", title: "Case study with Acme Logistics", dueDate: null, state: { name: "Done" }, assignee: { name: ME.name } },
  ] } },
});

// Google Drive: files.list with comments where the founder is asked to review.
export const drive = (now: Date) => ({
  files: [
    { id: "f1", name: "Seed round financial model v7", mimeType: "application/vnd.google-apps.spreadsheet", modifiedTime: iso(day(now, -1)), lastModifyingUser: { displayName: TEAM.sara.name }, comment: "@you please review the hiring assumptions before Thursday" },
    { id: "f2", name: "Sales comp plan draft", mimeType: "application/vnd.google-apps.document", modifiedTime: iso(day(now, 0)), lastModifyingUser: { displayName: TEAM.jonas.name }, comment: "@you need your sign-off on the AE commission rate" },
    { id: "f3", name: "Brand guidelines", mimeType: "application/pdf", modifiedTime: iso(day(now, -20)), lastModifyingUser: { displayName: TEAM.jonas.name }, comment: null },
  ],
});

export const FAKE = { notion, slack, gmail, calendar: calendarIcs, github, linear, drive };
