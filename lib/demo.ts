// Scripted demo month for TheAgentCompany (fictional). The three cards are
// real products/repos; the "why" bullets are written for the fictional company
// and make no claims about the products beyond what they are.
import type { Item } from "./profile";
import type { Teammate } from "./team";

export const DEMO_PEOPLE: Teammate[] = [
  { id: "mia", name: "Mia Holm", role: "Website lead", email: "mia@example.com", url: null, topics: [], focus: ["website", "landing pages", "visitor questions", "conversion"], footprint: [], sample: true },
  { id: "noah", name: "Noah Dahl", role: "Product designer", email: "noah@example.com", url: null, topics: [], focus: ["design system", "UI components", "prototypes", "onboarding flow"], footprint: [], sample: true },
];

// The thread the CTO card points to (also in the fake Gmail fixture's spirit).
export const DEMO_OBJECTION = {
  from: "Hannah Weiss, Head of IT at Northwind Logistics (prospect)",
  subject: "Re: TheAgentCompany pilot",
  quote: "Before we let your agents touch our systems we need to see how you test them against prompt injection and data leaks.",
};

const base = { date: "2026-12-10", text: "", preferred: false } as const;

export const DEMO_ITEMS: (Item & { to: string; why: string[] })[] = [
  {
    ...base, title: "NVIDIA/garak: open-source LLM vulnerability scanner", url: "https://github.com/NVIDIA/garak", domain: "github.com",
    topic: "ai_repo", topicLabel: "GitHub repo · AI security", to: "ali",
    take: "An open-source scanner that probes language-model apps for weaknesses such as prompt injection and data leakage.",
    value: `Answers Northwind's security objection with a test report instead of a promise.`,
    use: "Run it against the support agent before the Northwind security review and attach the report.",
    why: [
      `Northwind's Head of IT wrote: "${DEMO_OBJECTION.quote}"`,
      "A repeatable scan in CI turns security from a blocker into a line in the proposal.",
      "Ali owns the agent stack, so he can run it this week without new budget.",
    ], score: 10,
  },
  {
    ...base, title: "AgentDesk: an AI agent that answers website visitors", url: "https://agentdesk.ai", domain: "agentdesk.ai",
    topic: "ainews", topicLabel: "AI launch · website", to: "mia",
    take: "An AI agent product listed on Product Hunt and G2, aimed at handling visitor conversations.",
    value: "Could answer pricing and security questions on the site at night, when most demo requests arrive.",
    use: "Trial it on the pricing page for two weeks and compare demo bookings.",
    why: [
      "Most visitor questions on the pricing page repeat the same five answers.",
      "Mia owns the website and can test it without engineering time.",
      "If it books more demos, Jonas gets warmer leads in the pipeline.",
    ], score: 8,
  },
  {
    ...base, title: "shadcn-ui/ui: open-source UI components you copy into your app", url: "https://github.com/shadcn-ui/ui", domain: "github.com",
    topic: "ai_repo", topicLabel: "GitHub repo · UI", to: "noah",
    take: "A widely used open-source collection of UI components that teams copy into their own codebase and restyle.",
    value: "Gives the agent dashboard one consistent look without building a design system from scratch.",
    use: "Map the current dashboard screens to its components and prototype the onboarding flow.",
    why: [
      "The agent dashboard has three button styles and no shared components today.",
      "Noah can prototype in real components that engineering ships as is.",
      "A cleaner onboarding flow shortens the Northwind pilot setup.",
    ], score: 7,
  },
];
