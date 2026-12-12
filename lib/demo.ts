// Scripted demo month for TheAgentCompany (fictional B2B SaaS HR-tech startup: AI hiring
// and people analytics). News first: four real HR-tech news items from 1-12 Dec 2026, then
// two tools. Facts in titles/takes come from the linked sources; the team, the messages and
// the € figures are the fictional company's own.
import type { Item } from "./profile";
import type { Teammate } from "./team";

export const DEMO_PEOPLE: Teammate[] = [
  { id: "mia", name: "Mia Holm", role: "Website lead", email: "mia@example.com", url: null, topics: [], focus: ["website", "landing pages", "visitor questions", "conversion"], footprint: [], sample: true },
  { id: "noah", name: "Noah Dahl", role: "Product designer", email: "noah@example.com", url: null, topics: [], focus: ["design system", "UI components", "prototypes", "onboarding flow"], footprint: [], sample: true },
];

// The workspace messages each card is based on (fictional), written to match the news.
export type Basis = { source: "Gmail" | "Slack"; from: string; date: string; about: string; quote: string; channel?: string };
export const DEMO_BASIS: Record<string, Basis> = {
  factorial: { source: "Slack", channel: "#sales", from: "Jonas Berg", date: "2026-12-11", about: "German logistics prospects comparing us with Factorial",
    quote: "Both German logistics deals (Spedition Kraus, €62k and Nordfracht, €48k) said they're 'also looking at Factorial'. We have no story for frontline and shift workers." },
  workday: { source: "Slack", channel: "#product", from: "Noah Dahl", date: "2026-12-10", about: "customers asking why engagement scores dropped",
    quote: "Third renewal call this month where the HR lead asked 'why did engagement drop in Ops?' Our dashboard only shows the score, not the reason." },
  greythr: { source: "Slack", channel: "#engineering", from: "Ali Rahimi", date: "2026-12-09", about: "customers exporting CSVs into Claude and ChatGPT",
    quote: "Two customers export our people data to CSV every week and paste it into Claude. Should we just ship an MCP server?" },
  aiact: { source: "Gmail", from: "Lena Vogt, Procurement at Northwind Logistics (prospect)", date: "2026-12-08", about: "an EU AI Act clause in the contract",
    quote: "Because your product screens candidates with AI, legal needs an EU AI Act compliance clause in the MSA before we sign. What applies to you, and by when?" },
  garak: { source: "Gmail", from: "Hannah Weiss, Head of IT at Northwind Logistics (prospect)", date: "2026-12-09", about: "a security objection blocking the Northwind pilot",
    quote: "Before your hiring assistant touches our candidate and employee data we need to see how you test it against prompt injection and data leaks. Until then the pilot is on hold." },
  spott: { source: "Gmail", from: "Anna Krogh, angel investor", date: "2026-12-10", about: "how we differ from AI-native recruitment platforms",
    quote: "Ahead of the bridge round: how do you answer 'why not Spott?' They're AI-native recruitment and have a $21M Series A behind them." },
  agentdesk: { source: "Slack", channel: "#website", from: "Mia Holm", date: "2026-12-10", about: "visitors leaving the pricing page without booking a demo",
    quote: "Pricing page gets ~900 visits a week but only 12 demo bookings. Most chat questions come in after 18:00 when nobody answers." },
};

const item = (x: Omit<Item, "text" | "preferred"> & { to: string; why: string[]; basis: Basis }) => ({ text: "", preferred: false, ...x });

export const DEMO_ITEMS: (Item & { to: string; why: string[]; basis: Basis })[] = [
  item({
    title: "Factorial acquires Kenjo and Agyn and launches an AI Lab", url: "https://www.eu-startups.com/2026/12/spanish-unicorn-factorial-acquires-kenjo-and-agyn-and-launches-dedicated-ai-lab/",
    domain: "eu-startups.com", date: "2026-12-10", topic: "industry", topicLabel: "Industry news · competitor", to: "founder", basis: DEMO_BASIS.factorial,
    take: "Factorial bought Kenjo (about 1,100 customers, mostly logistics and manufacturing) to grow in Germany, and Agyn to run AI agents inside companies.",
    value: "Factorial will now show up in every German logistics deal.", use: "Write a frontline-hiring battlecard before the Kraus and Nordfracht calls.",
    why: [
      "€110k in open German logistics deals now face a competitor that just bought a logistics-focused HR tool.",
      "A one-page battlecard on frontline hiring keeps both deals from turning into a price fight.",
      "Decide this week whether frontline hiring is a market you defend or cede.",
    ], score: 10,
  }),
  item({
    title: "EU AI Act: high-risk rules for AI in hiring now apply from 2 December 2027", url: "https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng",
    domain: "eur-lex.europa.eu", date: "2026-07-24", topic: "industry", topicLabel: "Industry news · regulation", to: "founder", basis: DEMO_BASIS.aiact,
    take: "Regulation (EU) 2026/1744 moved the Annex III high-risk obligations, which cover AI used in recruitment and employment, from 2 August 2026 to 2 December 2027.",
    value: "Lets the Northwind clause commit to a dated plan instead of open-ended compliance.", use: "Draft the MSA clause with the 2 Dec 2027 date and our provider plan.",
    why: [
      "Keeps the €84k Northwind contract moving: the clause can name a real date instead of waiting on a 3-week legal draft.",
      "The same clause answers every enterprise buyer's AI questionnaire next year.",
      "Fines reach €15M or 3% of turnover (the lower for startups), so a written plan is a selling point for you in every enterprise deal.",
    ], score: 9,
  }),
  item({
    title: "RecTalk podcast: Spott's co-founder on AI-native recruiting, a $21M Series A and AI token costs", url: "https://rectalk.co.uk/episodes/is-ai-about-to-transform-the-recruitment-industry-forever-manu-vanderveeren-spott",
    domain: "rectalk.co.uk", date: "2026-12-09", topic: "industry", topicLabel: "Podcast · competitor funding", to: "founder", basis: DEMO_BASIS.spott,
    take: "52 minutes with Spott's co-founder on going from three consultants to a $21M Series A, whether AI-native platforms replace legacy ATS, and how AI token costs shape pricing.",
    value: "Gives you a sharp 'why us, not Spott' before the bridge round.", use: "Listen before the investor call and write the three-line answer.",
    why: [
      "Your investor asked the exact question this episode answers from the competitor's side.",
      "Their take on AI token costs is a check on your own gross margin before you raise.",
      "52 minutes on the commute beats a week of guessing their roadmap.",
    ], score: 9,
  }),
  item({
    title: "greytHR launches an MCP server that connects HR data to Claude, ChatGPT and Gemini", url: "https://www.greythr.com/blog/introducing-greythr-mcp/",
    domain: "greythr.com", date: "2026-12-07", topic: "ai_mcp", topicLabel: "Industry news · AI launch", to: "ali", basis: DEMO_BASIS.greythr,
    take: "greytHR shipped an MCP server with OAuth 2.1 sign-in, actions limited to the user's role, and every request logged.",
    value: "A ready blueprint for our own MCP server, so customers stop exporting CSVs.", use: "Spec our MCP server on greytHR's model: OAuth, role-scoped, audited.",
    why: [
      "Ends the weekly CSV exports two customers do today, which also leak data outside our audit log.",
      "Being inside the customer's AI assistant makes us harder to replace at renewal.",
      "greytHR's security model is the checklist Ali can copy for IT approval.",
    ], score: 8,
  }),
  item({
    title: "Workday makes Talent Sentiment Agent generally available", url: "https://blog.workday.com/en-us/introducing-talent-sentiment-agent-turn-employee-feedback-into-action.html",
    domain: "blog.workday.com", date: "2026-12-09", topic: "industry", topicLabel: "Industry news · competitor", to: "noah", basis: DEMO_BASIS.workday,
    take: "Workday's agent reads employee feedback, explains what is driving the scores, and flags each insight by urgency and impact.",
    value: "Buyers will now expect 'why' answers, not just engagement scores.", use: "Prototype a 'why it changed' panel on the engagement dashboard.",
    why: [
      "Three renewals this month asked exactly this question; a 'why' panel protects that revenue.",
      "Workday just set the bar, so mid-market buyers will ask for it in demos.",
      "Noah can prototype it on existing data in a week.",
    ], score: 7,
  }),
  item({
    title: "garak: open-source AI pentest scanner for LLM agents (NVIDIA)", url: "https://github.com/NVIDIA/garak", domain: "github.com",
    date: "2026-12-10", topic: "ai_repo", topicLabel: "AI tool · security", to: "ali", basis: DEMO_BASIS.garak,
    take: "Run an automated attack scan on our hiring assistant and send Northwind the report.",
    value: "Answers the security objection with evidence.", use: "Scan the hiring assistant this week and attach the report to the security review.",
    why: [
      "Unblocks the €84k/year Northwind pilot that is on hold today.",
      "A scan report in every proposal cuts security reviews from weeks to days.",
      "No new budget: open source, Ali can run it this week.",
    ], score: 6,
  }),
  item({
    title: "AgentDesk: AI agent that answers website visitors", url: "https://agentdesk.ai", domain: "agentdesk.ai",
    date: "2026-12-10", topic: "ainews", topicLabel: "AI tool · website", to: "mia", basis: DEMO_BASIS.agentdesk,
    take: "Put an AI agent on the pricing page to answer after-hours questions and book demos.",
    value: "Turns after-hours visits into booked demos.", use: "Trial it on the pricing page for two weeks and compare bookings.",
    why: [
      "Lifting bookings from 12 to 20 a week is ~35 more demos a month for Jonas's pipeline.",
      "Answers the questions that arrive after 18:00, when nobody is online today.",
      "Mia can run the trial alone: no engineering time.",
    ], score: 5,
  }),
];
