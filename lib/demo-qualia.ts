// Qualia (Copenhagen): the stage demo, as onboarding would find it. Every fact
// about the company and its people was checked against a public source on
// 12 Dec 2026 (listed in QUALIA.facts and on each person). The company is pinned to
// Qualia ApS, CVR 45685985 (secondary name Qualia Studios ApS, which is the LinkedIn page
// "qualia-studios" every person here lists); other companies named Qualia are excluded. Kept: names,
// current titles, profile links, what each person works on (WORKS_SRC). Reporting lines follow
// the founders' published areas. Fictional: the workspace messages each card is
// based on (written as from customers and investors, never put in the mouth of
// a real Qualia employee) and the € figures. No one is ever emailed: teammate
// addresses are @example.com.
import type { Item } from "./profile";
import { FOUNDER_ID, teamOf, type OrgPerson } from "./org";
import type { Basis as DemoBasis } from "./demo";
// Qualia works in Discord (thehub.io job post), so its messages can come from there too.
type Basis = Omit<DemoBasis, "source"> & { source: DemoBasis["source"] | "Discord" };

const li = (h: string) => `https://www.linkedin.com/in/${h}`;
const P = (id: string, name: string, role: string, dept: OrgPerson["dept"], manager: string | null, url: string, topics: OrgPerson["topics"], focus: string[], works: string, deptLabel?: string): OrgPerson =>
  ({ id, name, role, dept, manager, url, topics, focus, works, ...(deptLabel ? { deptLabel } : {}) });

// Teams and leads follow Partech's founder profile (as reported by Very Frontier, 30 Nov 2026):
// Kerj leads strategy and commercial, Brangstrup ML and robot learning, Cortina robotics and
// integration, Fällström data and the platform. Each person is placed by what Qualia's own posts,
// job ads or their profile say they work on; "works" is that line, with its source in WORKS_SRC.
const ML = "ML & robot learning", ROB = "Robotics & integration", PLAT = "Data & platform";
export const QUALIA_ORG: OrgPerson[] = [
  P(FOUNDER_ID, "Fabian Kerj", "Co-Founder & CEO", "ceo", null, li("fabiankerj"), ["ai_ceo", "fundraising", "industry"], ["fundraising", "customers", "hiring"], "Strategy, customers and the round"),
  P("ludvig", "Ludvig Erikson Brangstrup", "Co-Founder, ML & robot learning", "science", FOUNDER_ID, li("ludvig-erikson-brangstrup"), ["ai_repo", "leadership"], ["robot learning", "Stockholm office", "hiring"], "Leads ML and robot learning; building the Stockholm office", ML),
  P("quantao", "Quantao Yang", "Founding Research Engineer", "science", "ludvig", li("quantao-yang-4636559a"), ["ai_repo", "ai_eng"], ["robot learning", "VLA inference", "foundation models", "datasets"], "Faster policies: swapped the inference action decoder, same success, less compute"),
  P("artur", "Artur Habuda", "Embodied AI Engineer", "science", "ludvig", li("arturhabuda"), ["ai_repo"], ["VLA policies", "embodied AI", "teleoperation"], "Policy team: getting VLA policies to work on real tasks"),
  P("maria", "Maria Katranzopoulou", "Research / ML Engineer", "science", "ludvig", li("maria-katranzopoulou-40a02121a"), ["ai_repo"], ["vision-language-action models", "language grounding", "benchmarks"], "VLA research; thesis on language grounding in OpenVLA"),
  P("jonathan-t", "Jonathan Tybirk", "Robotics & ML Research Intern", "science", "ludvig", li("jonathantybirk"), ["ai_repo"], ["robotics research", "ML experiments"], "Robotics and ML research, alongside a DTU degree"),
  P("oscar", "Oscar R. Cortina", "Co-Founder, robotics & integration", "eng", FOUNDER_ID, li("oscar-r-cortina"), ["ai_repo", "leadership"], ["robotics integration", "customer deployments", "computer vision"], "Leads robotics and integration with customers' robots", ROB),
  P("adrian", "Adrian Llopart", "Senior AI and Robotics Engineer", "eng", "oscar", li("adrian-llopart"), ["ai_repo"], ["robot evaluation", "edge deployment", "ROS 2", "manipulation"], "Makes policies run reliably on physical hardware and edge devices"),
  P("johannes", "Johannes Severin Landbo Børresen", "Engineer, embodied AI", "eng", "oscar", li("johannes-boerresen"), ["ai_eng", "ai_repo"], ["infrastructure", "foundation model training", "hardware"], "Infrastructure, foundation-model training and hardware"),
  P("max", "Max Fällström", "Co-Founder, data & platform", "product", FOUNDER_ID, "https://profiler.dk/45685985", ["ai_eng", "leadership"], ["platform", "product engineering", "hiring"], "Leads data and the platform; hires the product engineers", PLAT),
  P("matan", "Matan Shenhav", "Founding Engineer & Frontend Lead", "product", "max", li("matan-shenhav"), ["ai_eng", "ai_repo"], ["frontend", "UI/UX", "training orchestrator", "CLI"], "Product frontend, UI/UX, the ML training orchestrator and the CLI"),
  P("jonathan-g", "Jonathan Giegold", "Machine Learning Engineer", "product", "max", li("jonathan-giegold"), ["ai_repo", "ai_eng"], ["training pipelines", "ML tooling", "product"], "Bridge between the robot-ML team and product software"),
  P("thuyet", "Thuyet Nguyen", "Software Engineer", "product", "max", "https://uk.linkedin.com/in/thuyet-ng-03", ["ai_eng"], ["robotics platform", "Svelte", "infrastructure"], "Platform and infrastructure engineering for the robotics platform"),
];
// Where each "works" line comes from (public, professional only).
export const WORKS_SRC: Record<string, string> = {
  you: "https://www.veryfrontier.com/news/qualia-9m-robot-data-physical-ai-funding",
  ludvig: "https://www.veryfrontier.com/news/qualia-9m-robot-data-physical-ai-funding",
  oscar: "https://www.veryfrontier.com/news/qualia-9m-robot-data-physical-ai-funding",
  max: "https://www.veryfrontier.com/news/qualia-9m-robot-data-physical-ai-funding",
  quantao: "https://www.linkedin.com/posts/qualia-studios_introducing-quantao-quantao-yang-has-activity-7497606171089043456-VQ_f",
  artur: "https://www.linkedin.com/posts/qualia-studios_introducing-our-new-team-member-artur-activity-7500109014156939265-wg8Z",
  maria: "https://linkedin.com/in/maria-katranzopoulou-40a02121a",
  "jonathan-t": "https://linkedin.com/in/jonathantybirk",
  adrian: "https://www.linkedin.com/posts/qualia-studios_getting-a-model-to-work-is-one-thing-getting-activity-7506265292050788354-sysD",
  johannes: "https://www.linkedin.com/posts/qualia-studios_employee-highlights-are-coming-to-the-qualia-activity-7492939295859666944-tCT2",
  matan: "https://www.shenhav.fyi/about",
  "jonathan-g": "https://www.linkedin.com/posts/qualia-studios_shoutout-to-jonathan-giegold-whos-been-activity-7510995954846760960-xgaM",
  thuyet: "https://www.linkedin.com/posts/thuyet-ng-03_exciting-time-at-qualia-were-building-at-activity-7429555637656920064-XIy5",
};
export const QUALIA_PEOPLE = teamOf(QUALIA_ORG);

export const QUALIA = {
  company: "Qualia, the understanding engine for robot data (Copenhagen)",
  name: "Fabian Kerj",
  site: "https://qualia.dev",
  // Shown as-is from qualia.dev's own homepage example (12 Dec 2026).
  founderRole: "Co-Founder & CEO",
  about: "Turns robot training and deployment data into understanding: what the robot did, how it grasped, where it hesitated, what went right and wrong. Platform or API, any robot, any model.",
  facts: [
    { label: "Founder", value: "Fabian Kerj, Co-Founder & CEO", url: li("fabiankerj") },
    { label: "Company", value: "Qualia ApS (also Qualia Studios ApS), CVR 45685985, Copenhagen, founded 17 June 2025", url: "https://profiler.dk/45685985" },
    { label: "Registry", value: "Fabian Kerj is CEO and chairman; robotics and spatial-AI developer tools", url: "https://www.proff.dk/firma/qualia-aps/k%C3%B8benhavn-k/internetdesign-og-programmering/0R77J5I0C2C" },
    { label: "Co-founders", value: "Oscar Cortina, Max Fällström, Ludvig Brangstrup", url: "https://oresundstartups.com/robot-startup-qualia-raises-over-e8m-from-partech-perplexity-and-heartcore/" },
    { label: "Funding", value: "$9M (€8.3M), led by Partech with Heartcore, Perplexity and Florent; announced 30 Nov 2026", url: "https://dealroom.co/news/177008-robotics-startup-qualia-raises-9m-to-scale-up-in-stockholm/" },
    { label: "Launch", value: "Qualia Platform launched 30 Nov 2026", url: "https://www.linkedin.com/posts/fabiankerj_today-were-launching-the-new-qualia-platform-activity-7533069884419850240-Hgkl" },
    { label: "Team size", value: "14 on LinkedIn, about 20 in total; 12 with public profiles listing a current role at Qualia", url: "https://www.linkedin.com/company/qualia-studios" },
    { label: "How you work", value: "Around 10 engineers, repos move fast, no PR purgatory, pilots talk to engineers from day one", url: "https://bebee.com/dk/jobs/research-engineer-robotics-foundation-models-qualia--techmap_dk_da1f9732-6346-4d8a-a25b-f40bea316f13" },
    { label: "Tools", value: "\"We work in Discord, we use AI for everything, we ship fast\" (Fabian's Founder's Associate job post)", url: "https://thehub.io/jobs/6995e6fdb90e21c9677f068c" },
    { label: "Stack", value: "Rust, Python, TypeScript, SvelteKit, GCP, Supabase, Verda and Modal (Product Engineer job post, Nov 2026)", url: "https://bebee.com/dk/jobs/product-engineer-medior-to-senior-robotics-platform-qualia-copenhagen-metropolitan-area--t7xk-841343661" },
    { label: "Robot data", value: "Reads LeRobot v2.1/v3 and ROS 2 MCAP; exports training sets in LeRobot format", url: "https://qualia.dev/" },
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
    quote: "We're about to buy a lot of head-mounted human video. Can Qualia tell us which of it is worth pretraining on?" },
  machinery: { source: "Gmail", from: "Sample message from a cobot maker's head of product safety", date: "2026-12-10", about: "evidence of training data for the Machinery Regulation technical file",
    quote: "Our cobot line ships under the new Machinery Regulation from 20 January 2027. Can Qualia give us per-episode evidence of what data our grasping policy was trained on? Our notified body will ask." },
  latent: { source: "Gmail", from: "Sample message from a Nordic fund partner", date: "2026-12-10", about: "how Qualia differs from LatentWorlds",
    quote: "Saw LatentWorlds raised $31M from Northzone yesterday for 'data infrastructure for physical AI'. How do you position against them when you pitch the next round?" },
  podcast: { source: "Discord", channel: "#research", from: "Sample message", date: "2026-12-11", about: "a competitor's CTO explaining their pitch on a podcast",
    quote: "Before Thursday's call with the logistics robot team: the LatentWorlds CTO was on The Robot Report Podcast today. Worth knowing their exact pitch." },
  rerun: { source: "Discord", channel: "#platform", from: "Sample message", date: "2026-12-09", about: "customers asking to inspect episodes next to Qualia's labels",
    quote: "Two pilot teams asked to scrub through an episode and see our labels on the same timeline. Do we build that viewer or use something?" },
  lerobot: { source: "Gmail", from: "Sample message from a humanoid startup's ML lead", date: "2026-12-10", about: "using Qualia's episode scores inside LeRobot training",
    quote: "We train with LeRobot. If your per-episode quality scores came in a format LeRobot reads, we'd weight our training with them tomorrow." },
  mm: { source: "Discord", channel: "#research", from: "Sample message", date: "2026-12-08", about: "how much robot data actually gets used in training",
    quote: "Customer asked what share of their 4,000 teleop hours is worth training on. We need a crisp answer with outside evidence." },
};

const item = (x: Omit<Item, "text" | "preferred"> & { to: string; why: string[]; basis: Basis }) => ({ text: "", preferred: false, ...x });

// Every card connects dots: a dated message from Qualia's world, a release from the last
// two weeks that changes one fact behind it, the business impact, and who should try it.
// Obvious news (funding rounds, launches Fabian would already have read) is left out.
export const QUALIA_ITEMS: (Item & { to: string; why: string[]; basis: Basis })[] = [
  item({
    title: "LeRobot now reads a score file at training time. Qualia's verdicts can be that file in every LeRobot team's training run",
    url: "https://github.com/huggingface/lerobot/releases/tag/v0.7.1", domain: "github.com", date: "2026-12-10",
    topic: "ai_repo", topicLabel: "Open source · robot learning", to: "quantao", basis: B.lerobot,
    target: { hours: 120, text: "~3 engineer-weeks of integration skipped, and a pilot one step from a paid contract (assumed ~€60k/year)" },
    take: "Until this week, weighting LeRobot training by episode quality meant a one-off script (compute_rabc_weights.py). v0.7.1 replaces it with lerobot-score: any per-episode score is stored under a score_name, and training reads it for sample weighting.",
    value: "The humanoid pilot's ask ('scores in a format LeRobot reads') is now a file format, not an integration project. Qualia's PASS/FAIL confidence becomes the weight that decides what their robot learns from.",
    use: "Quantao writes Qualia's episode scores as a lerobot-score file for the pilot's dataset and runs one weighted training job against their unweighted baseline.",
    why: [
      "What your engineers already know: LeRobot v0.7.1 (10 Dec) replaced its one-off weighting script with lerobot-score, a per-episode score file that training reads.",
      "What it means for Qualia: that file is a channel, not a feature. 88,808 public datasets from 8,907 accounts are already in LeRobot format (Robotics Center Index, 5 Dec), and each is now one export from being weighted by Qualia's verdicts.",
      "A second buyer: the file records which episodes were down-weighted and why. Cobot makers selling under the Machinery Regulation from 20 Jan 2027 can put that in their technical file, so the same export is a compliance record, sold to safety teams, not only ML teams.",
    ], score: 10,
  }),
  item({
    title: "Rerun 0.46 writes into the viewer LeRobot teams already have: ship Qualia's labels there instead of building a viewer",
    url: "https://github.com/rerun-io/rerun/releases/tag/0.46.0", domain: "github.com", date: "2026-12-11",
    topic: "ai_repo", topicLabel: "Open source · robot data viewer", to: "matan", basis: B.rerun,
    target: { hours: 240, text: "~6 weeks of frontend work on a custom episode viewer avoided" },
    take: "Rerun 0.46 adds write_segments(), write_asset() and write_blueprint() for catalog datasets from Python, and makes the Viewer API stable. LeRobot v0.7.1 depends on rerun-sdk, so teams training with LeRobot already have the viewer.",
    value: "The 'scrub an episode next to Qualia's labels' request no longer needs a Qualia-built viewer: the labels can be written as spans plus a blueprint into the viewer the customer already opens.",
    use: "Matan writes one pilot episode with Qualia's labels and a saved layout into Rerun DB Local, and sends the pilot team the link.",
    why: [
      "What changed: Rerun 0.46 (11 Dec) writes recordings and layouts into a Rerun catalog from Python, and LeRobot already installs Rerun.",
      "Impact: both pilot teams see Qualia's labels on their own episode timeline this month, and the same release lets the Rerun MCP server read a view's values, so the customer's agents can query Qualia's labels too.",
      "Your call, not Matan's: a custom episode viewer is ~6 weeks of frontend. This release lets you cut it from the roadmap before it starts.",
    ], score: 9,
  }),
  item({
    title: "Innodata is moving into robot data: a motion-capture lab, quality checks before training, independent evaluation. Qualia's pitch, from a new entrant",
    url: "https://machineminds.buzzsprout.com/2212148/episodes/20206731-why-1-000-hours-of-data-beats-a-million-with-frank-tanner", domain: "machineminds.buzzsprout.com", date: "2026-12-02",
    topic: "ainews", topicLabel: "Podcast · robot data quality", to: "adrian", basis: B.mm,
    target: { hours: 16, text: "~2 days saved on the customer's data-quality answer, plus a repeatable audit offer" },
    take: "Frank Tanner (Innodata) explains why most robotics training data goes unused, and argues for quality checks before training and curated sets over raw volume.",
    value: "A third party now states Qualia's claim in public. Paired with Qualia's own count of usable episodes, the customer gets an outside benchmark and their own number in the same report.",
    use: "Adrian runs Qualia over a sample of the customer's teleop hours, reports the share that passes, and quotes the episode in the cover note.",
    why: [
      "What was said (2 Dec): Innodata's VP of Robotics says most robot training data goes unused, argues for quality checks before data reaches training, and for independent robot evaluation.",
      "The surprise: that is Qualia's pitch, from a data-engineering company with a new Vicon motion-capture lab for humanoid training. Expect Innodata in the next bake-off.",
      "Use it twice: quote him in the 4,000-hour answer (outside proof beats a vendor claim), and get Qualia's usable-hours number in front of the customer before Innodata's lab does.",
    ], score: 8,
  }),
  // "Show more": precomputed, opened from the done screen. Same shape: message → release → impact → person.
  item({
    title: "A reproducible test shows bad demos cost SmolVLA 36 points. That is the answer to 'why not train on everything?'",
    url: "https://voxel51.com/blog/smolvla-fine-tuning-libero-data-quality", domain: "voxel51.com", date: "2026-12-03",
    topic: "ainews", topicLabel: "Research · robot data quality", to: "jonathan-g", basis: B.voxel,
    target: { hours: 6, text: "a prospect's main objection answered with public, reproducible numbers" },
    take: "Voxel51 broke 45% of 454 LIBERO demos and fine-tuned SmolVLA with LeRobot on clean and broken copies: 83.5% vs 47.0% success over 200 episodes each. Data and scripts are public.",
    value: "The prospect's objection now has an outside, reproducible answer.",
    use: "Jonathan G. reruns the public LIBERO scripts with Qualia's checks, so the slide shows Qualia catching the broken demos.",
    why: [
      "What changed: on 3 Dec a public test put a number on bad robot data: 36.5 points of success lost, and the training run never complained.",
      "Impact: the 'just train on everything' objection becomes a slide, not a debate.",
      "The non-obvious part: some planted errors were gripper flips you can't see in the video, and six of ten tasks dropped significantly while four didn't, with the same share of bad data. You can't guess which episodes hurt; you have to check each one.",
    ], score: 7,
  }),
  item({
    title: "Uploaders of LeRobot datasets doubled in a year: 2,260 accounts a quarter, 88,808 public datasets. Qualia's market is growing faster than anyone can check it",
    url: "https://www.roboticscenter.ai/rc-index/2026/robot-data", domain: "roboticscenter.ai", date: "2026-12-07",
    topic: "industry", topicLabel: "Market · robot data", to: "max", basis: B.index,
    target: { hours: 8, text: "a sized market slide for the next round and a target list of the most active LeRobot uploaders" },
    take: "The Robotics Center Index 2026 counted public LeRobot-tagged datasets on Hugging Face: 88,808 from 8,907 accounts on 5 Dec 2026, 62,365 created in 2026 alone against 25,363 in all of 2025, and uploaders per quarter up from 1,086 to 2,260 in a year.",
    value: "Every one of those datasets is in the format Qualia reads and exports, and almost none of them has been checked.",
    use: "Max pulls the list of the most active uploading accounts from the Hub and turns it into the outbound list for the platform.",
    why: [
      "What changed: on 7 Dec the Robotics Center Index put numbers on it: 88,808 public LeRobot datasets, 62,365 of them created this year, and uploading accounts doubled from 1,086 to 2,260 a quarter.",
      "Why it is news for Qualia: that is the market, counted, in Qualia's own format. More people recording robot data, fewer datasets each, and no one checking them.",
      "Impact: a sourced market slide for the next round, and a public list of the teams to sell to first.",
    ], score: 7,
  }),
  item({
    title: "Baidu's LoongForge now turns egocentric human video into robot demos for nine dexterous hands. Human video is becoming training data, and someone has to check it",
    url: "https://github.com/baidu-baige/LoongForge/releases/tag/v0.2.3", domain: "github.com", date: "2026-12-11",
    topic: "ai_repo", topicLabel: "Open source · human video to robot data", to: "artur", basis: B.loong,
    target: { hours: 30, text: "overnight evaluation sweeps cut to about an hour" },
    take: "LoongForge 0.2.3 adds Ego2Dex, which converts egocentric bimanual human video into demonstrations for nine dexterous hands, reads LeRobot v3 data, and adds parallel evaluation up to 23.2x faster end to end on RoboTwin.",
    value: "Converted human video will reach robot training with no one checking it. Qualia's per-episode checks can be that gate, and the same release speeds up the team's own evaluation.",
    use: "Artur runs tonight's RoboTwin sweep with LoongForge's published pi0.5 recipe and compares the numbers.",
    why: [
      "What changed: on 11 Dec LoongForge added Ego2Dex: egocentric bimanual human video in, robot demonstrations for nine dexterous hands out, in LeRobot v3 data.",
      "Why it is news for Qualia: a bad human clip now becomes a bad robot demo automatically. The checks Qualia runs on teleop episodes become the gate for converted human demos, a second data source to sell into.",
      "Same release, for Artur's overnight sweeps: parallel RoboTwin evaluation, up to 23.2x faster end to end."
    ], score: 5,
  }),
  item({
    title: "Open-HumanWAM-50K: curated human video beat uncurated, 52.2% vs 43.2%. Exactly what the humanoid pilot is about to buy",
    url: "https://voxel51.com/blog/open-humanwam-50k-egocentric-video-dataset", domain: "voxel51.com", date: "2026-12-01",
    topic: "ainews", topicLabel: "Dataset · egocentric video", to: "maria", basis: B.ego,
    target: { hours: 24, text: "a new 'which human video is worth it' service for the humanoid pilot" },
    take: "Open-HumanWAM-50K keeps 50,000 of 104,000 hours of first-person video for robot pretraining. In the paper's ablation, curated actions beat uncurated on new scenes (52.2% vs 43.2%).",
    value: "Public evidence that curating human video pays, just as the pilot plans to buy it.",
    use: "Maria scores a sample of the pilot's planned video with Qualia and reports which share passes.",
    why: [
      "What changed: on 1 Dec a 50,000-hour public release showed curation lifting success on new scenes by 9 points.",
      "Impact: Qualia can sell its checks for human video, not just robot recordings.",
      "The catch nobody headlines: about 81% of the hours are internet video whose wrist poses and captions are estimated by models. The labels decide the result (13.0% → 34.8% with hand labels), so checking those estimates is Qualia's job.",
    ], score: 4,
  }),
  item({
    title: "The Machinery Regulation applies from 20 January 2027: Qualia's lineage answers the cobot customer's notified-body question",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R1744", domain: "eur-lex.europa.eu", date: "2026-07-24",
    topic: "industry", topicLabel: "Regulation · EU robotics", to: "oscar", basis: B.machinery,
    target: { hours: 20, text: "a compliance export the cobot customer needs before January" },
    take: "Regulation (EU) 2023/1230 applies from 20 January 2027; machine-learning safety components need third-party conformity assessment. The Digital Omnibus on AI (2026/1744) moved AI in machinery under it, with AI requirements by 2 August 2028.",
    value: "Qualia already traces every model to the recordings it learned from, which is the evidence a notified body asks for.",
    use: "Oscar maps Qualia's lineage export to the technical-file questions with the cobot customer.",
    why: [
      "What changed: from 20 January 2027, machine-learning safety components in machinery need a third-party conformity assessment: a notified body, not a self-declaration.",
      "The non-obvious part: the Digital Omnibus on AI (2026/1744) moved AI in machinery under this regulation, with AI requirements by 2 August 2028. Notified bodies will ask what a cobot's policy learned from, and per-episode verdicts are that record.",
      "Impact: a second buyer with a fixed date, the cobot maker's safety team, for the same export the ML team already wants.",
    ], score: 3,
  }),
];
