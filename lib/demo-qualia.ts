// Qualia (Copenhagen): the stage demo, as onboarding would find it. Every fact
// about the company and its people was checked against a public source on
// 12 Dec 2026 (listed in QUALIA.facts and on each person). The company is pinned to
// Qualia ApS, CVR 45685985 (secondary name Qualia Studios ApS, which is the LinkedIn page
// "qualia-studios" every person here lists); other companies named Qualia are excluded. Kept: names,
// current titles, profile links. Not public, so inferred and editable on
// screen: who reports to whom. Fictional: the workspace messages each card is
// based on (written as from customers and investors, never put in the mouth of
// a real Qualia employee) and the € figures. No one is ever emailed: teammate
// addresses are @example.com.
import type { Item } from "./profile";
import { FOUNDER_ID, teamOf, type OrgPerson } from "./org";
import type { Basis } from "./demo";

const li = (h: string) => `https://www.linkedin.com/in/${h}`;
const P = (id: string, name: string, role: string, dept: OrgPerson["dept"], manager: string | null, url: string, topics: OrgPerson["topics"], focus: string[]): OrgPerson =>
  ({ id, name, role, dept, manager, url, topics, focus });

export const QUALIA_ORG: OrgPerson[] = [
  P(FOUNDER_ID, "Fabian Kerj", "Co-Founder & CEO", "ceo", null, li("fabiankerj"), ["ai_ceo", "fundraising", "industry"], ["fundraising", "customers", "hiring"]),
  P("oscar", "Oscar R. Cortina", "Co-Founder", "founders", FOUNDER_ID, li("oscar-r-cortina"), ["fundraising", "leadership"], ["strategy", "customers", "partnerships"]),
  P("ludvig", "Ludvig Erikson Brangstrup", "Co-Founder", "founders", FOUNDER_ID, li("ludvig-erikson-brangstrup"), ["fundraising", "leadership"], ["Stockholm office", "strategy", "hiring"]),
  P("max", "Max Fällström", "Co-Founder & Director", "founders", FOUNDER_ID, "https://profiler.dk/45685985", ["leadership"], ["strategy", "product"]),
  P("quantao", "Quantao Yang", "Founding Research Engineer", "eng", FOUNDER_ID, li("quantao-yang-4636559a"), ["ai_repo", "ai_eng"], ["robot learning", "foundation models", "mobile manipulation", "datasets"]),
  P("matan", "Matan Shenhav", "Founding Engineer & Frontend Lead", "eng", FOUNDER_ID, li("matan-shenhav"), ["ai_eng", "ai_repo"], ["frontend", "data visualization", "analytics apps", "platform UI"]),
  P("adrian", "Adrian Llopart", "Senior AI and Robotics Engineer", "eng", "quantao", li("adrian-llopart"), ["ai_repo"], ["humanoid robotics", "sim-to-real", "motion", "robot evaluation"]),
  P("artur", "Artur Habuda", "Embodied AI Engineer", "eng", "quantao", li("arturhabuda"), ["ai_repo"], ["robotics foundation models", "embodied AI", "teleoperation"]),
  P("jonathan-g", "Jonathan Giegold", "Machine Learning Engineer", "eng", "quantao", li("jonathan-giegold"), ["ai_repo"], ["training pipelines", "dataloaders", "evaluation"]),
  P("maria", "Maria Katranzopoulou", "Research / ML Engineer", "eng", "quantao", li("maria-katranzopoulou-40a02121a"), ["ai_repo"], ["research", "post-training", "benchmarks"]),
  P("jonathan-t", "Jonathan Tybirk", "Robotics & ML Research Intern", "eng", "quantao", li("jonathantybirk"), ["ai_repo"], ["robotics research", "ML experiments"]),
  P("thuyet", "Thuyet Nguyen", "Software Engineer", "eng", "matan", "https://uk.linkedin.com/in/thuyet-ng-03", ["ai_eng"], ["robotics platform", "backend", "APIs"]),
];
export const QUALIA_PEOPLE = teamOf(QUALIA_ORG);

export const QUALIA = {
  company: "Qualia, the understanding engine for robot data (Copenhagen)",
  name: "Fabian Kerj",
  site: "https://qualia.dev",
  // Shown as-is from qualia.dev's own homepage example (12 Dec 2026).
  sample: { label: "What Qualia returns for one robot episode (from qualia.dev)", verdict: "FAIL", confidence: 0.98, summary: "The box placed by the right arm on the lower tier tips onto its side during release and remains that way at the end, although the container is empty and both arms retract." },
  founderRole: "Co-Founder & CEO",
  about: "Turns robot training and deployment data into understanding: what the robot did, how it grasped, where it hesitated, what went right and wrong. Platform or API, any robot, any model.",
  facts: [
    { label: "Founder", value: "Fabian Kerj, Co-Founder & CEO", url: li("fabiankerj") },
    { label: "Company", value: "Qualia ApS (also Qualia Studios ApS), CVR 45685985, Copenhagen, founded 17 June 2025", url: "https://profiler.dk/45685985" },
    { label: "Registry", value: "Fabian Kerj is CEO and chairman; robotics and spatial-AI developer tools", url: "https://www.proff.dk/firma/qualia-aps/k%C3%B8benhavn-k/internetdesign-og-programmering/0R77J5I0C2C" },
    { label: "Co-founders", value: "Oscar Cortina, Max Fällström, Ludvig Brangstrup", url: "https://oresundstartups.com/robot-startup-qualia-raises-over-e8m-from-partech-perplexity-and-heartcore/" },
    { label: "Funding", value: "$9M (€8.3M), led by Partech with Heartcore, Perplexity and Florent; announced 30 Nov 2026", url: "https://dealroom.co/news/177008-robotics-startup-qualia-raises-9m-to-scale-up-in-stockholm/" },
    { label: "Launch", value: "Qualia Platform launched 30 Nov 2026", url: "https://www.linkedin.com/posts/fabiankerj_today-were-launching-the-new-qualia-platform-activity-7533069884419850240-Hgkl" },
    { label: "Team size", value: "20 employees; 11 with public profiles listing a current role at Qualia", url: "https://oresundstartups.com/robot-startup-qualia-raises-over-e8m-from-partech-perplexity-and-heartcore/" },
  ],
};

// Fictional messages, from outside the company.
const B: Record<string, Basis> = {
  machinery: { source: "Gmail", from: "Head of Product Safety at a cobot maker (pilot customer)", date: "2026-12-10", about: "evidence of training data for the Machinery Regulation technical file",
    quote: "Our cobot line ships under the new Machinery Regulation from 20 January 2027. Can Qualia give us per-episode evidence of what data our grasping policy was trained on? Our notified body will ask." },
  latent: { source: "Gmail", from: "Partner at a Nordic fund (investor update reply)", date: "2026-12-10", about: "how Qualia differs from LatentWorlds",
    quote: "Saw LatentWorlds raised $31M from Northzone yesterday for 'data infrastructure for physical AI'. How do you position against them when you pitch the next round?" },
  podcast: { source: "Slack", channel: "#research", from: "Sample message", date: "2026-12-11", about: "a competitor's CTO explaining their pitch on a podcast",
    quote: "Before Thursday's call with the logistics robot team: the LatentWorlds CTO was on The Robot Report Podcast today. Worth knowing their exact pitch." },
  rerun: { source: "Slack", channel: "#platform", from: "Sample message", date: "2026-12-09", about: "customers asking to inspect episodes next to Qualia's labels",
    quote: "Two pilot teams asked to scrub through an episode and see our labels on the same timeline. Do we build that viewer or use something?" },
  lerobot: { source: "Gmail", from: "ML lead at a humanoid startup (pilot customer)", date: "2026-12-10", about: "using Qualia's episode scores inside LeRobot training",
    quote: "We train with LeRobot. If your per-episode quality scores came in a format LeRobot reads, we'd weight our training with them tomorrow." },
  mm: { source: "Slack", channel: "#research", from: "Sample message", date: "2026-12-08", about: "how much robot data actually gets used in training",
    quote: "Customer asked what share of their 4,000 teleop hours is worth training on. We need a crisp answer with outside evidence." },
};

const item = (x: Omit<Item, "text" | "preferred"> & { to: string; why: string[]; basis: Basis }) => ({ text: "", preferred: false, ...x });

export const QUALIA_ITEMS: (Item & { to: string; why: string[]; basis: Basis })[] = [
  // Top 3, one of each kind: competitor funding (Fabian keeps it), EU regulation (Quantao), a podcast (Adrian).
  item({
    title: "LatentWorlds raises $31M seed led by Northzone for physical AI data infrastructure",
    url: "https://www.businesswire.com/news/home/20261209071256/en/LatentWorlds-Raises-%2431M-Seed-to-Build-the-Modern-Data-Infrastructure-Stack-for-Physical-AI", domain: "businesswire.com", date: "2026-12-09",
    topic: "industry", topicLabel: "Industry news · competitor funding", to: "founder", basis: B.latent,
    take: "Zurich-based LatentWorlds raised $31M led by Northzone to cover the robot data stack: collection from any machine, dataset creation, training and evaluation. It opens a San Francisco office in 2027.",
    value: "A well-funded rival now pitches the same buyers, three times Qualia's last round.",
    use: "Write a one-page 'understanding, not storage' comparison for investors and the next three customer calls.",
    why: [
      "Your next investors will ask this question; answer it before the round, not in it.",
      "They sell plumbing (collection, format, storage); Qualia sells what is in the data. Say it first.",
      "Their US expansion is in 2027: a window to win the European robotics teams now.",
    ], score: 10,
  }),
  item({
    title: "EU Machinery Regulation applies from 20 January 2027; AI safety rules for robots follow by 2 August 2028",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R1744", domain: "eur-lex.europa.eu", date: "2026-07-24",
    topic: "industry", topicLabel: "Regulation · EU robotics", to: "quantao", basis: B.machinery,
    take: "Regulation (EU) 2023/1230 applies from 20 January 2027, and machine-learning safety components need third-party conformity assessment (Annex I Part A, points 5 and 6). The Digital Omnibus on AI (Regulation (EU) 2026/1744) moved AI in machinery under the Machinery Regulation, with AI Act requirements added by delegated acts that apply by 2 August 2028.",
    value: "Robot makers will need evidence of what their models were trained on, which is what Qualia already produces.",
    use: "Quantao maps which fields of Qualia's per-episode report answer the notified body's questions, so the cobot pilot gets a technical-file export before January.",
    why: [
      "Turns a compliance deadline into a reason to buy: every EU robot maker faces the same 20 January 2027 date.",
      "Upsell on the pilot: a compliance report tier on top of the platform (assumption: €40k/year per OEM).",
      "Positions Qualia with notified bodies early, before competitors frame the category.",
    ], score: 9,
  }),
  item({
    title: "The Robot Report Podcast, episode 274: the hidden data problem holding back physical AI (with LatentWorlds' CTO)",
    url: "https://www.therobotreport.com/the-hidden-data-problem-holding-back-physical-ai/", domain: "therobotreport.com", date: "2026-12-11",
    topic: "industry", topicLabel: "Podcast · robot data quality", to: "adrian", basis: B.podcast,
    take: "Alejandro Daniel Noel, LatentWorlds' co-founder and CTO, explains their DataCore product: robot fleet data infrastructure, policy CI/CD, edge-to-cloud capture and reproducible datasets.",
    value: "A competitor's CTO on what makes robot episodes worth training on, which is Adrian's evaluation work.",
    use: "Adrian lists the three quality claims they make and checks each against Qualia's FAIL/PASS episode scores before Thursday's call.",
    why: [
      "Engineering hears the competitor's quality claims first-hand, not from a press release.",
      "Their focus is fleet plumbing; Qualia's edge is judging what happened in each episode.",
      "Under an hour, and it's from yesterday.",
    ], score: 8,
  }),
  // Then tools, to the person who will use them.
  item({
    title: "LeRobot v0.7.1: episode scoring is now one command (lerobot-score)",
    url: "https://github.com/huggingface/lerobot/releases/tag/v0.7.1", domain: "github.com", date: "2026-12-10",
    topic: "ai_repo", topicLabel: "Open source · robot learning", to: "quantao", basis: B.lerobot,
    take: "Hugging Face's LeRobot replaced its reward-weighting scripts with lerobot-score, which writes per-episode scores that training reads for sample weighting.",
    value: "Puts Qualia's quality scores straight into the most-used open robot training stack.",
    use: "Export Qualia episode scores in the lerobot-score format and test weighted training on one pilot dataset.",
    why: [
      "The humanoid pilot said they'd use it tomorrow: a direct path to a paid contract (assumption: €60k/year).",
      "Every LeRobot user becomes a possible Qualia user with zero integration work.",
      "About a week of research engineering, no new infrastructure.",
    ], score: 8,
  }),
  item({
    title: "Rerun 0.46: upload to catalog datasets from Python, resume the dataloader mid-epoch",
    url: "https://github.com/rerun-io/rerun/releases/tag/0.46.0", domain: "github.com", date: "2026-12-11",
    topic: "ai_repo", topicLabel: "Open source · robot data viewer", to: "matan", basis: B.rerun,
    take: "Rerun, the open-source viewer and database for multimodal robot data, adds Python writes to catalog datasets, a stable Viewer API and dataloader resume.",
    value: "Customers get an episode viewer with Qualia's labels on the timeline without Qualia building one.",
    use: "Prototype 'open in Rerun' for one pilot episode with Qualia labels as annotated spans.",
    why: [
      "Answers the two pilot teams' request this month instead of next quarter.",
      "Saves building and maintaining a custom video and timeline viewer.",
      "Open source with an MCP server, so agents can query the same data.",
    ], score: 7,
  }),
  item({
    title: "Machine Minds podcast: why 1,000 hours of data beats a million (Innodata's VP of Robotics)",
    url: "https://machineminds.buzzsprout.com/2212148/episodes/20206731-why-1-000-hours-of-data-beats-a-million-with-frank-tanner", domain: "machineminds.buzzsprout.com", date: "2026-12-02",
    topic: "ainews", topicLabel: "Podcast · robot data quality", to: "adrian", basis: B.mm,
    take: "Frank Tanner on why so much robotics training data goes unused, real-time quality checks before training, and why curated datasets beat raw volume.",
    value: "Outside evidence for the answer customers keep asking for: how much of their data is worth training on.",
    use: "Pull two quotable points for the customer data-quality report template.",
    why: [
      "Makes Qualia's core claim with a third party's voice in customer decks.",
      "Covers real-to-sim-to-real pipelines, close to Adrian's humanoid work.",
      "One listen, reusable in every pilot review.",
    ], score: 6,
  }),
];
