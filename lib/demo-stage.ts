// Contoso Robotics: the stage demo, a fictional robot-data startup in Copenhagen.
// Every person, title and fact below is made up for the demo; the people are not
// real and the URLs are placeholders. The cards point to real public releases
// (open-source projects, papers, regulation), connected to fictional messages.
// No one is ever emailed: teammate addresses are @example.com.
import type { Item } from "./profile";
import { FOUNDER_ID, teamOf, type OrgPerson } from "./org";
import type { Basis as DemoBasis } from "./demo";
// Contoso Robotics works in Discord, so its messages can come from there too.
type Basis = Omit<DemoBasis, "source"> & { source: DemoBasis["source"] | "Discord" };

const ex = (h: string) => `https://contoso-robotics.example/team/${h}`;
const P = (id: string, name: string, role: string, dept: OrgPerson["dept"], manager: string | null, url: string, topics: OrgPerson["topics"], focus: string[], works: string, deptLabel?: string): OrgPerson =>
  ({ id, name, role, dept, manager, url, topics, focus, works, ...(deptLabel ? { deptLabel } : {}) });

const ML = "ML & robot learning", ROB = "Robotics & integration", PLAT = "Data & platform";
export const STAGE_ORG: OrgPerson[] = [
  P(FOUNDER_ID, "Alex Morgan", "Co-Founder & CEO", "ceo", null, ex("alex"), ["ai_ceo", "fundraising", "industry"], ["fundraising", "customers", "hiring"], "Strategy, customers and the round"),
  P("lena", "Lena Berg", "Co-Founder, ML & robot learning", "science", FOUNDER_ID, ex("lena"), ["ai_repo", "leadership"], ["robot learning", "research hiring"], "Leads ML and robot learning", ML),
  P("kai", "Kai Tanaka", "Founding Research Engineer", "science", "lena", ex("kai"), ["ai_repo", "ai_eng"], ["robot learning", "VLA inference", "foundation models", "datasets"], "Faster policies and cheaper inference"),
  P("ravi", "Ravi Patel", "Embodied AI Engineer", "science", "lena", ex("ravi"), ["ai_repo"], ["VLA policies", "embodied AI", "teleoperation"], "Getting VLA policies to work on real tasks"),
  P("mira", "Mira Novak", "Research / ML Engineer", "science", "lena", ex("mira"), ["ai_repo"], ["vision-language-action models", "language grounding", "benchmarks"], "VLA research and benchmarks"),
  P("theo", "Theo Lind", "Robotics & ML Research Intern", "science", "lena", ex("theo"), ["ai_repo"], ["robotics research", "ML experiments"], "Robotics and ML experiments"),
  P("omar", "Omar Reyes", "Co-Founder, robotics & integration", "eng", FOUNDER_ID, ex("omar"), ["ai_repo", "leadership"], ["robotics integration", "customer deployments", "computer vision"], "Leads robotics and integration with customers' robots", ROB),
  P("diego", "Diego Alvarez", "Senior AI and Robotics Engineer", "eng", "omar", ex("diego"), ["ai_repo"], ["robot evaluation", "edge deployment", "ROS 2", "manipulation"], "Makes policies run reliably on hardware and edge devices"),
  P("henrik", "Henrik Sand", "Engineer, embodied AI", "eng", "omar", ex("henrik"), ["ai_eng", "ai_repo"], ["infrastructure", "foundation model training", "hardware"], "Infrastructure, model training and hardware"),
  P("maja", "Maja Holt", "Co-Founder, data & platform", "product", FOUNDER_ID, ex("maja"), ["ai_eng", "leadership"], ["platform", "product engineering", "hiring"], "Leads data and the platform", PLAT),
  P("noa", "Noa Levi", "Founding Engineer & Frontend Lead", "product", "maja", ex("noa"), ["ai_eng", "ai_repo"], ["frontend", "UI/UX", "training orchestrator", "CLI"], "Product frontend, the training orchestrator and the CLI"),
  P("elias", "Elias Brandt", "Machine Learning Engineer", "product", "maja", ex("elias"), ["ai_repo", "ai_eng"], ["training pipelines", "ML tooling", "product"], "Bridge between the robot-ML team and product software"),
  P("tuan", "Tuan Le", "Software Engineer", "product", "maja", ex("tuan"), ["ai_eng"], ["robotics platform", "Svelte", "infrastructure"], "Platform and infrastructure engineering"),
];
// Where each "works" line would come from in a real lookup (placeholders here).
export const WORKS_SRC: Record<string, string> = Object.fromEntries(STAGE_ORG.map((p) => [p.id, p.url ?? ""]));
export const STAGE_PEOPLE = teamOf(STAGE_ORG);

export const STAGE = {
  company: "Contoso Robotics, robot-data understanding (Copenhagen, fictional)",
  name: "Alex Morgan",
  site: "https://contoso-robotics.example",
  founderRole: "Co-Founder & CEO",
  about: "Turns robot training and deployment data into understanding: what the robot did, how it grasped, where it hesitated, what went right and wrong. Platform or API, any robot, any model.",
  facts: [
    { label: "Founder", value: "Alex Morgan, Co-Founder & CEO", url: ex("alex") },
    { label: "Company", value: "Contoso Robotics, Copenhagen (fictional demo company)", url: "https://contoso-robotics.example" },
    { label: "Co-founders", value: "Omar Reyes, Maja Holt, Lena Berg", url: ex("") },
    { label: "Funding", value: "Seed round, recently announced (fictional)", url: "https://contoso-robotics.example/news" },
    { label: "Team size", value: "12 people with public profiles", url: ex("") },
    { label: "How you work", value: "Around 10 engineers, repos move fast, pilots talk to engineers from day one", url: "https://contoso-robotics.example/jobs" },
    { label: "Tools", value: "Discord, GitHub, AI everywhere, ship fast", url: "https://contoso-robotics.example/jobs" },
    { label: "Robot data", value: "Reads LeRobot v2.1/v3 and ROS 2 MCAP; exports training sets in LeRobot format", url: "https://contoso-robotics.example" },
  ],
};

// Fictional messages, from outside the company.
const B: Record<string, Basis> = {
  voxel: { source: "Gmail", from: "Sample message from a warehouse robotics VP Engineering (prospect)", date: "2026-12-09", about: "why pay for curation instead of training on everything",
    quote: "Honest question before we sign: why pay to curate? We'd rather just train on all 2,000 hours and let the model sort it out." },
  index: { source: "Discord", channel: "#general", from: "Sample message", date: "2026-12-08", about: "how big the robot-data market really is",
    quote: "Investors keep asking how many teams actually record robot data. Do we have a number that isn't our own guess?" },
  loong: { source: "Discord", channel: "#policy", from: "Sample message", date: "2026-12-11", about: "evaluation sweeps taking all night",
    quote: "Every pi0.5 eval sweep on RoboTwin runs overnight, so we test one recipe a day." },
  ego: { source: "Gmail", from: "Sample message from a humanoid startup's head of data", date: "2026-12-08", about: "adding egocentric human video to their robot data",
    quote: "We're about to buy a lot of head-mounted human video. Can Contoso Robotics tell us which of it is worth pretraining on?" },
  machinery: { source: "Gmail", from: "Sample message from a cobot maker's head of product safety", date: "2026-12-10", about: "evidence of training data for the Machinery Regulation technical file",
    quote: "Our cobot line ships under the new Machinery Regulation from 20 January 2027. Can Contoso Robotics give us per-episode evidence of what data our grasping policy was trained on? Our notified body will ask." },
  latent: { source: "Gmail", from: "Sample message from a Nordic fund partner", date: "2026-12-10", about: "how Contoso Robotics differs from LatentWorlds",
    quote: "Saw LatentWorlds raised $31M from Northzone yesterday for 'data infrastructure for physical AI'. How do you position against them when you pitch the next round?" },
  podcast: { source: "Discord", channel: "#research", from: "Sample message", date: "2026-12-11", about: "a competitor's CTO explaining their pitch on a podcast",
    quote: "Before Thursday's call with the logistics robot team: the LatentWorlds CTO was on The Robot Report Podcast today. Worth knowing their exact pitch." },
  rerun: { source: "Discord", channel: "#platform", from: "Sample message", date: "2026-12-09", about: "customers asking to inspect episodes next to Contoso Robotics's labels",
    quote: "Two pilot teams asked to scrub through an episode and see our labels on the same timeline. Do we build that viewer or use something?" },
  lerobot: { source: "Gmail", from: "Sample message from a humanoid startup's ML lead", date: "2026-12-10", about: "using Contoso Robotics's episode scores inside LeRobot training",
    quote: "We train with LeRobot. If your per-episode quality scores came in a format LeRobot reads, we'd weight our training with them tomorrow." },
  mm: { source: "Discord", channel: "#research", from: "Sample message", date: "2026-12-08", about: "how much robot data actually gets used in training",
    quote: "Customer asked what share of their 4,000 teleop hours is worth training on. We need a crisp answer with outside evidence." },
};

const item = (x: Omit<Item, "text" | "preferred"> & { to: string; why: string[]; basis: Basis }) => ({ text: "", preferred: false, ...x });

// Every card connects dots: a dated message from Contoso Robotics's world, a release from the last
// two weeks that changes one fact behind it, the business impact, and who should try it.
// Obvious news (funding rounds, launches Alex would already have read) is left out.
export const STAGE_ITEMS: (Item & { to: string; why: string[]; basis: Basis })[] = [
  item({
    title: "LeRobot now reads a score file at training time. Contoso Robotics's verdicts can be that file in every LeRobot team's training run",
    url: "https://github.com/huggingface/lerobot/releases/tag/v0.7.1", domain: "github.com", date: "2026-12-10",
    topic: "ai_repo", topicLabel: "Open source · robot learning", to: "kai", basis: B.lerobot,
    target: { hours: 120, text: "~3 engineer-weeks of integration skipped, and a pilot one step from a paid contract (assumed ~€60k/year)" },
    take: "Until this week, weighting LeRobot training by episode quality meant a one-off script (compute_rabc_weights.py). v0.7.1 replaces it with lerobot-score: any per-episode score is stored under a score_name, and training reads it for sample weighting.",
    value: "The humanoid pilot's ask ('scores in a format LeRobot reads') is now a file format, not an integration project. Contoso Robotics's PASS/FAIL confidence becomes the weight that decides what their robot learns from.",
    use: "Kai writes Contoso Robotics's episode scores as a lerobot-score file for the pilot's dataset and runs one weighted training job against their unweighted baseline.",
    why: [
      "What your engineers already know: LeRobot v0.7.1 (10 Dec) replaced its one-off weighting script with lerobot-score, a per-episode score file that training reads.",
      "What it means for Contoso Robotics: that file is a channel, not a feature. 88,808 public datasets from 8,907 accounts are already in LeRobot format (Robotics Center Index, 5 Dec), and each is now one export from being weighted by Contoso Robotics's verdicts.",
      "A second buyer: the file records which episodes were down-weighted and why. Cobot makers selling under the Machinery Regulation from 20 Jan 2027 can put that in their technical file, so the same export is a compliance record, sold to safety teams, not only ML teams.",
    ], score: 10,
  }),
  item({
    title: "Rerun 0.46 writes into the viewer LeRobot teams already have: ship Contoso Robotics's labels there instead of building a viewer",
    url: "https://github.com/rerun-io/rerun/releases/tag/0.46.0", domain: "github.com", date: "2026-12-11",
    topic: "ai_repo", topicLabel: "Open source · robot data viewer", to: "noa", basis: B.rerun,
    target: { hours: 240, text: "~6 weeks of frontend work on a custom episode viewer avoided" },
    take: "Rerun 0.46 adds write_segments(), write_asset() and write_blueprint() for catalog datasets from Python, and makes the Viewer API stable. LeRobot v0.7.1 depends on rerun-sdk, so teams training with LeRobot already have the viewer.",
    value: "The 'scrub an episode next to Contoso Robotics's labels' request no longer needs a Contoso Robotics-built viewer: the labels can be written as spans plus a blueprint into the viewer the customer already opens.",
    use: "Noa writes one pilot episode with Contoso Robotics's labels and a saved layout into Rerun DB Local, and sends the pilot team the link.",
    why: [
      "What changed: Rerun 0.46 (11 Dec) writes recordings and layouts into a Rerun catalog from Python, and LeRobot already installs Rerun.",
      "Impact: both pilot teams see Contoso Robotics's labels on their own episode timeline this month, and the same release lets the Rerun MCP server read a view's values, so the customer's agents can query Contoso Robotics's labels too.",
      "Your call, not Noa's: a custom episode viewer is ~6 weeks of frontend. This release lets you cut it from the roadmap before it starts.",
    ], score: 9,
  }),
  item({
    title: "Innodata is moving into robot data: a motion-capture lab, quality checks before training, independent evaluation. Contoso Robotics's pitch, from a new entrant",
    url: "https://machineminds.buzzsprout.com/2212148/episodes/20206731-why-1-000-hours-of-data-beats-a-million-with-frank-tanner", domain: "machineminds.buzzsprout.com", date: "2026-12-02",
    topic: "ainews", topicLabel: "Podcast · robot data quality", to: "diego", basis: B.mm,
    target: { hours: 16, text: "~2 days saved on the customer's data-quality answer, plus a repeatable audit offer" },
    take: "Frank Tanner (Innodata) explains why most robotics training data goes unused, and argues for quality checks before training and curated sets over raw volume.",
    value: "A third party now states Contoso Robotics's claim in public. Paired with Contoso Robotics's own count of usable episodes, the customer gets an outside benchmark and their own number in the same report.",
    use: "Diego runs Contoso Robotics over a sample of the customer's teleop hours, reports the share that passes, and quotes the episode in the cover note.",
    why: [
      "What was said (2 Dec): Innodata's VP of Robotics says most robot training data goes unused, argues for quality checks before data reaches training, and for independent robot evaluation.",
      "The surprise: that is Contoso Robotics's pitch, from a data-engineering company with a new Vicon motion-capture lab for humanoid training. Expect Innodata in the next bake-off.",
      "Use it twice: quote him in the 4,000-hour answer (outside proof beats a vendor claim), and get Contoso Robotics's usable-hours number in front of the customer before Innodata's lab does.",
    ], score: 8,
  }),
  // "Show more": precomputed, opened from the done screen. Same shape: message → release → impact → person.
  item({
    title: "A reproducible test shows bad demos cost SmolVLA 36 points. That is the answer to 'why not train on everything?'",
    url: "https://voxel51.com/blog/smolvla-fine-tuning-libero-data-quality", domain: "voxel51.com", date: "2026-12-03",
    topic: "ainews", topicLabel: "Research · robot data quality", to: "elias", basis: B.voxel,
    target: { hours: 6, text: "a prospect's main objection answered with public, reproducible numbers" },
    take: "Voxel51 broke 45% of 454 LIBERO demos and fine-tuned SmolVLA with LeRobot on clean and broken copies: 83.5% vs 47.0% success over 200 episodes each. Data and scripts are public.",
    value: "The prospect's objection now has an outside, reproducible answer.",
    use: "Theo G. reruns the public LIBERO scripts with Contoso Robotics's checks, so the slide shows Contoso Robotics catching the broken demos.",
    why: [
      "What changed: on 3 Dec a public test put a number on bad robot data: 36.5 points of success lost, and the training run never complained.",
      "Impact: the 'just train on everything' objection becomes a slide, not a debate.",
      "The non-obvious part: some planted errors were gripper flips you can't see in the video, and six of ten tasks dropped significantly while four didn't, with the same share of bad data. You can't guess which episodes hurt; you have to check each one.",
    ], score: 7,
  }),
  item({
    title: "Uploaders of LeRobot datasets doubled in a year: 2,260 accounts a quarter, 88,808 public datasets. Contoso Robotics's market is growing faster than anyone can check it",
    url: "https://www.roboticscenter.ai/rc-index/2026/robot-data", domain: "roboticscenter.ai", date: "2026-12-07",
    topic: "industry", topicLabel: "Market · robot data", to: "maja", basis: B.index,
    target: { hours: 8, text: "a sized market slide for the next round and a target list of the most active LeRobot uploaders" },
    take: "The Robotics Center Index 2026 counted public LeRobot-tagged datasets on Hugging Face: 88,808 from 8,907 accounts on 5 Dec 2026, 62,365 created in 2026 alone against 25,363 in all of 2025, and uploaders per quarter up from 1,086 to 2,260 in a year.",
    value: "Every one of those datasets is in the format Contoso Robotics reads and exports, and almost none of them has been checked.",
    use: "Maja pulls the list of the most active uploading accounts from the Hub and turns it into the outbound list for the platform.",
    why: [
      "What changed: on 7 Dec the Robotics Center Index put numbers on it: 88,808 public LeRobot datasets, 62,365 of them created this year, and uploading accounts doubled from 1,086 to 2,260 a quarter.",
      "Why it is news for Contoso Robotics: that is the market, counted, in Contoso Robotics's own format. More people recording robot data, fewer datasets each, and no one checking them.",
      "Impact: a sourced market slide for the next round, and a public list of the teams to sell to first.",
    ], score: 7,
  }),
  item({
    title: "Baidu's LoongForge now turns egocentric human video into robot demos for nine dexterous hands. Human video is becoming training data, and someone has to check it",
    url: "https://github.com/baidu-baige/LoongForge/releases/tag/v0.2.3", domain: "github.com", date: "2026-12-11",
    topic: "ai_repo", topicLabel: "Open source · human video to robot data", to: "ravi", basis: B.loong,
    target: { hours: 30, text: "overnight evaluation sweeps cut to about an hour" },
    take: "LoongForge 0.2.3 adds Ego2Dex, which converts egocentric bimanual human video into demonstrations for nine dexterous hands, reads LeRobot v3 data, and adds parallel evaluation up to 23.2x faster end to end on RoboTwin.",
    value: "Converted human video will reach robot training with no one checking it. Contoso Robotics's per-episode checks can be that gate, and the same release speeds up the team's own evaluation.",
    use: "Ravi runs tonight's RoboTwin sweep with LoongForge's published pi0.5 recipe and compares the numbers.",
    why: [
      "What changed: on 11 Dec LoongForge added Ego2Dex: egocentric bimanual human video in, robot demonstrations for nine dexterous hands out, in LeRobot v3 data.",
      "Why it is news for Contoso Robotics: a bad human clip now becomes a bad robot demo automatically. The checks Contoso Robotics runs on teleop episodes become the gate for converted human demos, a second data source to sell into.",
      "Same release, for Ravi's overnight sweeps: parallel RoboTwin evaluation, up to 23.2x faster end to end."
    ], score: 5,
  }),
  item({
    title: "Open-HumanWAM-50K: curated human video beat uncurated, 52.2% vs 43.2%. Exactly what the humanoid pilot is about to buy",
    url: "https://voxel51.com/blog/open-humanwam-50k-egocentric-video-dataset", domain: "voxel51.com", date: "2026-12-01",
    topic: "ainews", topicLabel: "Dataset · egocentric video", to: "mira", basis: B.ego,
    target: { hours: 24, text: "a new 'which human video is worth it' service for the humanoid pilot" },
    take: "Open-HumanWAM-50K keeps 50,000 of 104,000 hours of first-person video for robot pretraining. In the paper's ablation, curated actions beat uncurated on new scenes (52.2% vs 43.2%).",
    value: "Public evidence that curating human video pays, just as the pilot plans to buy it.",
    use: "Mira scores a sample of the pilot's planned video with Contoso Robotics and reports which share passes.",
    why: [
      "What changed: on 1 Dec a 50,000-hour public release showed curation lifting success on new scenes by 9 points.",
      "Impact: Contoso Robotics can sell its checks for human video, not just robot recordings.",
      "The catch nobody headlines: about 81% of the hours are internet video whose wrist poses and captions are estimated by models. The labels decide the result (13.0% → 34.8% with hand labels), so checking those estimates is Contoso Robotics's job.",
    ], score: 4,
  }),
  item({
    title: "The Machinery Regulation applies from 20 January 2027: Contoso Robotics's lineage answers the cobot customer's notified-body question",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R1744", domain: "eur-lex.europa.eu", date: "2026-07-24",
    topic: "industry", topicLabel: "Regulation · EU robotics", to: "omar", basis: B.machinery,
    target: { hours: 20, text: "a compliance export the cobot customer needs before January" },
    take: "Regulation (EU) 2023/1230 applies from 20 January 2027; machine-learning safety components need third-party conformity assessment. The Digital Omnibus on AI (2026/1744) moved AI in machinery under it, with AI requirements by 2 August 2028.",
    value: "Contoso Robotics already traces every model to the recordings it learned from, which is the evidence a notified body asks for.",
    use: "Omar maps Contoso Robotics's lineage export to the technical-file questions with the cobot customer.",
    why: [
      "What changed: from 20 January 2027, machine-learning safety components in machinery need a third-party conformity assessment: a notified body, not a self-declaration.",
      "The non-obvious part: the Digital Omnibus on AI (2026/1744) moved AI in machinery under this regulation, with AI requirements by 2 August 2028. Notified bodies will ask what a cobot's policy learned from, and per-episode verdicts are that record.",
      "Impact: a second buyer with a fixed date, the cobot maker's safety team, for the same export the ML team already wants.",
    ], score: 3,
  }),
];
