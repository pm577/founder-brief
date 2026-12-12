// Scripted demo month for TheAgentCompany (fictional B2B SaaS HR-tech startup). The three cards are
// real products/repos; the "why" bullets are written for the fictional company
// and make no claims about the products beyond what they are.
import type { Item } from "./profile";
import type { Teammate } from "./team";

export const DEMO_PEOPLE: Teammate[] = [
  { id: "mia", name: "Mia Holm", role: "Website lead", email: "mia@example.com", url: null, topics: [], focus: ["website", "landing pages", "visitor questions", "conversion"], footprint: [], sample: true },
  { id: "noah", name: "Noah Dahl", role: "Product designer", email: "noah@example.com", url: null, topics: [], focus: ["design system", "UI components", "prototypes", "onboarding flow"], footprint: [], sample: true },
];

// The workspace messages each card is based on (fictional, dated relative to the demo).
export type Basis = { source: "Gmail" | "Slack"; from: string; date: string; about: string; quote: string; channel?: string };
export const DEMO_BASIS: Record<string, Basis> = {
  ali: { source: "Gmail", from: "Hannah Weiss, Head of IT at Northwind Logistics (prospect)", date: "2026-12-09", about: "a security objection blocking the Northwind pilot",
    quote: "Before your hiring assistant touches our candidate and employee data we need to see how you test it against prompt injection and data leaks. Until then the pilot is on hold." },
  mia: { source: "Slack", channel: "#website", from: "Mia Holm", date: "2026-12-10", about: "visitors leaving the pricing page without booking a demo",
    quote: "Pricing page gets ~900 visits a week but only 12 demo bookings. Most chat questions come in after 18:00 when nobody answers." },
  sara: { source: "Slack", channel: "#finance", from: "Sara Lind", date: "2026-12-08", about: "an enterprise contract asking for an EU AI Act clause",
    quote: "Northwind's procurement wants an EU AI Act compliance clause in the MSA because we screen candidates with AI. Legal quoted 3 weeks. Do we know what actually applies to us?" },
  noah: { source: "Slack", channel: "#product", from: "Noah Dahl", date: "2026-12-11", about: "a dashboard that slows down every pilot setup",
    quote: "Northwind's HR admin needed a 45-minute call just to find the screening settings. We have three button styles and no shared components." },
};

const base = { date: "2026-12-10", text: "", preferred: false } as const;

// Figures in the bullets are the fictional company's own numbers, not claims about the products.
export const DEMO_ITEMS: (Item & { to: string; why: string[]; basis: Basis })[] = [
  {
    ...base, title: "garak: open-source AI pentest scanner for LLM agents (NVIDIA)", url: "https://github.com/NVIDIA/garak", domain: "github.com",
    topic: "ai_repo", topicLabel: "AI security · GitHub", to: "ali", basis: DEMO_BASIS.ali,
    take: "Run an automated attack scan on our hiring assistant and send Northwind the report.",
    value: "Unblocks the €84k Northwind deal by answering the security objection with evidence.",
    use: "Scan the hiring assistant this week and attach the report to the Northwind security review.",
    why: [
      "Unblocks the €84k/year Northwind pilot that is on hold today.",
      "A scan report in every proposal cuts security review from ~6 weeks to days for the next enterprise buyers.",
      "No new budget: open source, Ali can run it this week.",
    ], score: 10,
  },
  {
    ...base, title: "AgentDesk: AI agent that answers website visitors", url: "https://agentdesk.ai", domain: "agentdesk.ai",
    topic: "ainews", topicLabel: "AI launch · website", to: "mia", basis: DEMO_BASIS.mia,
    take: "Put an AI agent on the pricing page to answer the after-hours questions and book demos.",
    value: "Turns after-hours pricing-page visits into booked demos.",
    use: "Trial it on the pricing page for two weeks and compare demo bookings.",
    why: [
      "Lifting bookings from 12 to 20 a week is ~35 more demos a month for Jonas's pipeline.",
      "Answers the questions that arrive after 18:00, when nobody is online today.",
      "Mia can run the trial alone: no engineering time.",
    ], score: 8,
  },
  {
    ...base, title: "shadcn/ui: open-source UI components you copy into your app", url: "https://github.com/shadcn-ui/ui", domain: "github.com",
    topic: "ai_repo", topicLabel: "UI · GitHub", to: "noah", basis: DEMO_BASIS.noah,
    take: "Rebuild the agent settings screens on one shared component set.",
    value: "Makes pilot setup self-serve instead of a 45-minute call.",
    use: "Prototype the agent settings and onboarding flow with its components.",
    why: [
      "Self-serve setup saves ~45 minutes of founder time on every pilot.",
      "Faster setup means pilots start in days, so revenue lands a month earlier.",
      "Engineering ships Noah's prototype as is: no redesign handover.",
    ], score: 7,
  },
  {
    ...base, title: "EU AI Act: AI used in hiring and HR is classed as high-risk", url: "https://artificialintelligenceact.eu/", domain: "artificialintelligenceact.eu",
    topic: "industry", topicLabel: "Industry news · regulation", to: "sara", basis: DEMO_BASIS.sara,
    take: "AI used for recruitment and employee management sits in the Act's high-risk list, so the clause can be written from those specific obligations instead of a 3-week open-ended legal draft.",
    value: "Keeps the Northwind contract on schedule.",
    use: "Map our screening and analytics features to the high-risk obligations and draft the MSA clause with legal.",
    why: [
      "Keeps the €84k Northwind contract on schedule instead of waiting 3 weeks for legal.",
      "The same clause answers the next enterprise buyer's procurement questionnaire.",
      "Sara owns contracts and compliance, so nothing waits on the founder.",
    ], score: 6,
  },
];
