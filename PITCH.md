# Relay: pitch notes

## YC pitch (12 Dec 2026)

### One-liner (YC asks for 50 characters or less)
**Matches new AI tools to your team's real problems** (49 characters)

### Two-sentence pitch (YC format)
**Relay reads a startup's Slack, email, Notion, GitHub and calendar, finds the problems the team keeps complaining about, and each week shows the founder the new AI tools that fix them. When the sales lead writes on Slack that call notes take an hour, the founder gets a tool that writes them, taps yes, and the sales lead has it that day.**

Built on YC's "Format 1": sentence one says what we do, sentence two gives an example (Airbnb's is the model). It starts with the company name, uses no "you" (that would make it a customer pitch), avoids jargon such as "platform" and "delegation", and creates a picture an investor can repeat back. It covers half the product on purpose; the moat and the outcome data are for the follow-up questions.

Alternate (Format 2, problem then how): Relay tells startup founders which new AI tools fix problems their own team has written about. We read the company's Slack, email, Notion, GitHub and calendar, match each complaint to this week's launches, and send the tool to the teammate who owns the problem.

Sources: Michael Seibel (2016), "How to Pitch Your Company" (YC partners rework the two-sentence pitch "every group office hours for the entire batch"; the Email Test), https://www.ycombinator.com/blog/how-to-pitch-your-company. Kevin Hale (2019), "How to Pitch Your Startup" (lead with what, not why or how), https://www.ycombinator.com/library/6q-how-to-pitch-your-startup. The two formats and the common mistakes come from "YC Pitch & Deal Structure 101", a copy of YC batch material hosted by a third party, https://3cubed.vc/documents/YC-PDS101.pdf.

### Stage version for this jury (Qualia demo, 12 Dec 2026)
Two sentences, using the demo's own example so the pitch and the screen say the same thing:
**Relay matches what shipped this week to what your customers and team already asked for, and hands each match to the person who will use it. On 10 December a humanoid pilot customer asked Qualia for episode scores LeRobot can read; the same day LeRobot v0.7.1 shipped `lerobot-score`, so Fabian gets one card, taps Send, and Quantao has the export task that afternoon.**

Why this beats "the engineers already follow LeRobot": the engineer sees the release, the CEO sees the customer email, and nobody holds both on the same afternoon. Relay's unit is the pair (dated ask + dated release + owner), not the news item.

ROI line for stage (one card, not the survey average): the LeRobot card turns a ~3 engineer-week integration into a file export and moves a pilot one step from a paid contract. Relay costs €300 a month; one card like that a quarter covers a year. The generic version (three people, two hours a week, €51.7/h) stays as backup.

### The delegation layer (stage paragraph, ~80 words)
> Relay starts as a free brief for founders: three things that shipped this week, each tied to a problem your team already raised, and one tap hands it to the right person. The brief is free; teams pay when they start handing work to each other. Every Yes, No and "not mine" teaches us who owns what; every 30-day check records whether the tool stuck. That becomes the only record of which tools stick at which companies, and with whom. Today the founder approves each hand-off. Once the record is right, Relay routes them itself.

Why this wording: no "wedge, ledger, moat, endgame" stack (molefrog hears a deck, not a product); "routes them itself once the record is right" instead of "delegates automatically" (Fabian won't hand over routing until it has earned it); "free brief, paid hand-offs" matches the open-core model below (Thorup would catch "free" against €300).

### Jury questions (12 Dec 2026), with answers
**Alexander Thorup** (CEO Altid Hjem, agent-first operator, ex-EY, fractional CFO)
1. *"376 hours is your own estimate. What has anyone actually adopted?"* Nothing yet, and we say so. Each card carries its own estimate and its assumption; the metric we will report is tools still in use 30 days after the yes, from a 10-founder pilot starting next week.
2. *"Why €300 flat and not per outcome?"* Flat is what a founder can approve without a meeting. Once we can measure 30-day adoption, we move to a lower base plus a fee per adopted tool; we can't price on outcomes before we can measure them.
3. *"My coding agents already pick up issues. Why not just tell Claude to watch releases?"* An agent watches what you point it at. Relay chooses what to point at: it joins a dated customer ask to a dated release and names the owner. That join, and the record of which ones got used, is the product. Relay also runs as an MCP server, so your agents can call it.

**Alexey Taktarov / molefrog** (founder moi.computer, Fira YC W25, resume.io; open source and hackathon builder)
1. *"Is any of this live, or a replay?"* Fabian's path replays research verified this morning so the stage is deterministic. Type any other name and the same flow runs live: public profiles, company register, team. The connectors are front end only today; the Slack bot and MCP server are real and pass our smoke tests.
2. *"What breaks first at 100 companies?"* Matching quality, not infrastructure. A wrong card costs trust fast, so every card shows its evidence and a No with a reason changes next month's picks.
3. *"Why a web app and not inside Slack or Discord?"* It is both: the same card renders in Slack, on the web and over MCP. The web view is for the demo.

**Fabian Kerj** (Co-founder and CEO of Qualia, robot-data platform; ex-Antler)
1. *"Ludvig's team already follows LeRobot. What do I learn?"* Not the release. You learn that the release answers the humanoid pilot's 10 Dec email, and that Quantao should do the export today. The engineer sees releases, you see customer emails; Relay holds both.
2. *"You'd read our Gmail and Discord. Why would I allow that?"* Read-only, and we keep the extracted problem and its date, not the archive. Start with one channel; every card links back to the message it came from.
3. *"Where did my team chart come from?"* Public profiles and posts only: 12 people with a current Qualia role, placed under the co-founder their own posts and the Partech profile name. You confirm before anything is saved; nothing is sent to anyone.

### What we make (plain version, the "could you rebuild it from this" test)
A Slack bot and web app for the founder of a 10 to 100 person company. It connects to the team's tools, extracts dated problems ("8 Dec, #sales: Mette says CRM notes take an hour after every call"), and matches them against the week's AI launches, open-source repos and MCP servers. The founder gets three cards, each with the evidence, the launch link and a worth-switching score against the tool the team already uses (time to switch, ease for staff, whether context comes along, whether it is clearly better, whether it will stay better). Yes routes the card to the teammate who owns the problem; No is recorded with its reason. Works in Slack, on the web, or from Claude and other assistants over MCP.

### Problem
Founders know AI could take work off their team, but finding the right tool is a second job. Hundreds of AI products launch each week, and the news is written for everyone, not for the Tuesday Slack thread where sales complained about CRM notes. So the founder reads, bookmarks, forgets, and the team keeps doing the work by hand. The evidence that discovery and fit, not access, is the bottleneck:
- Only 28% of employees know how to use their company's AI applications (WalkMe, State of Digital Adoption 2025, vendor survey).
- 77% of AI users switch between several AI tools every week, and a third use four or more (Glean Work AI Index 2026, n=6,000 US/UK/AU digital workers, self-report).
- Only 26% of AI users say their leadership is aligned on AI, and 45% say it feels safer to stick to current goals than redesign work (Microsoft Work Trend Index 2026, n=20,000, self-report).
- Of enterprise AI tools evaluated, 5% reach production, and the blocker the authors name is that tools don't learn from feedback or context (MIT Project NANDA, "The GenAI Divide", 2025; 300 public initiatives, 52 interviews, 153 survey responses; contested methodology, treat as directional).

### Solution
1. **Plug in.** Slack, Gmail, Notion, GitHub and Calendar, read-only. We keep the problem and its date, not the message archive.
2. **Top three, with receipts.** Each card says "Based on the Slack message on 8 Dec about CRM notes, this launch removes that step," with the link and a worth-switching verdict (switch, pilot or wait).
3. **Yes or no.** Yes delegates to the right teammate with a setup brief; the teammate can answer "not mine" and the routing corrects itself. No is logged with a reason and changes next week's picks.
4. **Learns from outcomes.** Every yes, no, "not mine" and real adoption is a labelled example of what this team acts on.

### Why now
- **Launch volume.** The supply of AI tools, open-source agents and MCP servers grows weekly; no founder can track it, and generic newsletters can't match it to one company.
- **Access to context became cheap and standard.** OAuth connectors and the Model Context Protocol mean a small product can read a team's tools in minutes, and assistants such as Claude can call our cards as a tool.
- **Models can now read a messy Slack thread and state the problem precisely**, with the date and quote, at a cost of cents per company per week.
- **SMEs are adopting now.** EU firms using AI went from 13.5% in 2024 to 20.0% in 2025; Denmark leads at 42.0% (+14.5 points in a year), and 37.5% of Danish firms with 10 to 49 staff already use AI (Eurostat isoc_eb_ai, 2025). The next question for them is not "should we" but "which tool, for which job, for whom".

### Insight (what we know that others don't)
The crowd of 2026 YC companies in AI adoption looks **inside-out**: map how work happens, then automate it (Autostep, P26; Ontora, P26, Berlin; BaseFrame, W26; Linc, S23; screenpipe, S26), or govern and measure the tools already in use (Wayne, ELI; Mica, S24, for sharing internally built skills). We look **outside-in**: the world ships a new fix every week, and the scarce thing is the match between one launch and one dated problem, plus the person who will actually use it. The match is cheap to make and expensive to make well; what makes it good is outcome data. Nobody else records "CFO at a 30-person SaaS company said yes to tool X for problem Y, and was still using it 30 days later". That data set is the moat, and it starts on day one.

### The VC case (Thiel's questions)
Framed on Peter Thiel and Blake Masters (2014), *Zero to One*, Crown Business: the secret, the monopoly built by starting small, and durability ("last mover advantage").

**Contrarian line:** Founders don't have an information problem, they have a routing problem. The news about new AI tools is everywhere; what is missing is knowing who in the company should know about it and act on it.

**The secret:** No one maps who in a company should know or act on what. Org charts list titles, and project tools list tasks someone already assigned. Nothing records "this kind of new thing belongs to Mette", and that knowledge lives only in the founder's head. Relay learns it from every yes, no and "not mine".

**The data moat, three assets that build with use:**
1. **Ownership graph** (per company): who owns which kind of problem, learned from yes/no routing and "not mine" corrections. It gets sharper each week and leaves with no one.
2. **Adoption ledger** (across companies): which tools are still used 30 days later, by role, company size and problem. This is the part a competitor cannot copy without the same history.
3. **Problem index** (across companies): the dated problems teams actually write about, anonymised and grouped. It shows which problems are common before vendors know.

**Monopoly path:** Start with Danish founders of 10 to 50 person companies, a market small enough to own in a year and dense enough that founders talk to each other. Then the Nordics, then every company with more work than its founder can route. Each step reuses the ledger, so the picks get better as the market grows.

**Endgame: automated delegation recommendations.** Today the founder decides who gets each card. Next, Relay recommends the owner for each new thing across the whole company (tools, tasks, requests, inbound) and the founder taps to approve. Then Autopilot: routes the team has approved often enough go straight to the owner, and the founder sees a weekly summary and can undo. Each step is earned by approval rates, not switched on by default.

**Weak points an investor will push on:**
- The ownership graph is mostly company-specific, so its network effect is weaker than it sounds; the cross-company value sits in the adoption ledger, which needs scale before it beats a good guess.
- Autopilot asks founders to give up a control they value. The trust ladder (recommend, approve, automate per route) has to be shown with real approval rates, not promised.
- Routing is a feature others could add: Slack, Notion and Microsoft already have the org data. The defence is speed and the outcome history, so the ledger has to start now.

### Market (bottom-up)
- Price: €300 per company per month (≈ €3,600 a year), flat to start; per-seat for the teammates who receive cards later.
- Beachhead: Denmark's ~2,500 VC-funded startups (Venture Insights and DI, Startup Barometer 2026, CVR data) → ~€9M ARR at full penetration. Small, but it is the EU's highest-adoption market and lets us learn fast in one language and one founder network.
- Expansion: the EU has ~1.53 million enterprises with 10+ employees (Eurostat ICT survey frame, 2025) → ~€5.5B a year at €3,600. Add the US and UK and the number roughly doubles.
- Second revenue line (later, only with the data to back it): tool vendors pay to reach the role and problem their product fits, priced per verified adoption, not per impression. This only works if recommendations stay ranked by outcomes, so it waits until the core is trusted.

### ROI angle
**Stage line:** A 15-person Danish startup spends about €1,300 a month on three people each hunting for AI tools two hours a week. Relay costs €300 and pays for itself if it saves one of them 80 minutes a week.

How the number is built (assumptions stated, change them as the pilot data comes in):
- Danish labour cost is €51.7 per hour (Eurostat 2025, lc_lci_lev, firms with 10+ staff). This is the national average, so it understates founders and engineers.
- Three people (the founder and two leads) each spend 2 hours a week finding, reading about and trying AI tools. That is below every survey figure below, on purpose.
- 3 × 2 h × €51.7 × 4.33 weeks ≈ €1,340 a month. €300 ÷ €51.7 ≈ 5.8 hours a month, about 80 minutes a week, to break even.
- The bigger return is the tool itself: one adopted tool that saves the sales lead an hour per call is worth more than the search time. Measure it in the pilot as hours saved per adopted tool.

Evidence on time spent (no rigorous study measures tool-research time alone; read these as directional):
- **Picking the right tools is the top blocker.** 31% of 3,313 executives and founders name it as their single biggest AI blocker, ahead of skills (27%) and time (16%); 55% are still exploring or testing (The AI Report, "Where You Stand" benchmark, Jul to Nov 2026; self-selected, http://www.theaireport.ai/tools/benchmark/executives-and-founders).
- **Founders carry the work themselves.** 72% of founders and operators spend 4+ hours a week on AI admin, including deciding which tool to use next, 34% spend 8+, and 68% have nobody they trust to evaluate which tools the team should use (Base, "AI Admin Debt" study, 2026; n=74 US, self-selected, small; https://basehq.com/research/ai-admin-debt-study/).
- **Engineers spend even more.** 30% of developers spend 6 to 10 hours a week learning AI or new technologies and 28% spend more than 10 (BairesDev Dev Barometer Q3 2026; n=705, vendor survey).
- Left out on purpose: "73% of founders spend 10+ hours a week researching AI tools" (Startup Stage newsletter, 2025). It comes from reading Reddit threads, not a survey.

### Business model: open core
**Open source (free, self-host):** the routing engine, the connectors (Slack, Gmail, Notion, GitHub, Calendar), the MCP server, the Slack bot and the worth-switching rules. Anyone can run Relay on their own server, and the community writes the next connectors. This is the distribution: a founder or CTO tries it in an afternoon without a sales call.

**Paid:**
1. **Relay Cloud**, €300 per company per month: hosted in the EU, no setup, kept up to date.
2. **Ledger picks**: launches ranked by what was still in use 30 days later at similar companies and roles. Give to get: only companies that contribute their own outcomes (opt-in, anonymised, aggregates only, never message text) receive ledger-ranked picks. It is on in Cloud by default with a clear off switch, and available to self-hosters who opt in.
3. **Team and Autopilot**, from €10 per employee per month: owner recommendations for everything new across the company, approval flows, and Autopilot for routes the team has approved often enough.
4. **VC portfolio licence**, about €30k per fund per year: Relay Cloud for every portfolio company plus portfolio-wide adoption benchmarks ("which tools stuck across our 40 companies").

**The tension, stated plainly:** once the engine is open, the ledger is the only moat. Anyone can fork the routing; nobody can fork three years of "who adopted what, and was it still in use after 30 days". So opt-in contribution is the number to watch from day one. If fewer than half of Cloud companies contribute, the moat is not forming.

**Comparables:** both are open-source or source-available companies with a hosted paid tier, valued at roughly 50 to 60 times estimated ARR. Supabase raised at $10.5B in June 2026 (CNBC) on about $170M ARR (Sacra estimate), and n8n took SAP money at $5.2B in May 2026 on about $100M ARR (Sacra estimate). The catch: both have developer funnels in the millions (Supabase about 10M developers, n8n 1.7M monthly builders). Relay's buyer is a founder, a much smaller and slower funnel, so don't borrow their multiples without that caveat.

### Year one, specifically (to December 2027)
Targets, each one an assumption to test:
- **Adoption:** 2,000 self-hosted installs, 250 Relay Cloud companies (Denmark first, then Sweden and Norway), 5 VC funds covering about 150 portfolio companies.
- **Revenue:** 250 × €3,600 + 5 × €30k ≈ **€1.05M ARR**.
- **Data**, from about 300 contributing companies on average across the year (Cloud, fund portfolios and opted-in self-hosters), 3 cards a week:
  - about **45,000 founder yes/no decisions**, each with a reason when no;
  - about **18,000 delegations** at a 40% yes rate, each with the teammate's "mine / not mine", which is the training data for the ownership graph across about 15,000 people;
  - about **4,500 adoption ledger rows** at 25% still in use after 30 days, each with role, company size, problem type, tool and the tool it replaced;
  - about **225,000 dated problems** in the problem index (15 per company per week).
- **What the data must prove by month 12:**
  - Owner recommendations are right first time at least 80% of the time on held-out routes. That unlocks year 2.
  - Ledger-ranked picks get a yes more often than picks without the ledger.
  - At least 50% of Cloud companies contribute to the ledger.
- **Honest limit:** 4,500 ledger rows spread over about 50 roles × 30 problem types is about 3 outcomes per cell, too thin to rank tools cell by cell. Year one needs a hierarchical model that borrows strength across similar roles and problems (the same method as the psychometric scoring work on the team), and it has to say how sure it is.

### Path to a decacorn (€10B)
At 15 to 20 times ARR, €10B needs about €500 to 700M ARR. At open-source multiples it needs less, but plan on the conservative case. Both payroll decacorns were valued near $17B at about $1B annual revenue: Rippling ($16.8B, May 2025) and Deel ($17.3B, October 2025). Both sell per employee to growing companies, and that is the pricing Relay has to reach.

| Stage | Years | Product | Market | Paying companies | Price | ARR |
|---|---|---|---|---|---|---|
| 1. Tool scout | 1 | three AI launches a week, yes/no, delegate | Denmark → Nordics | 400 | €300/company + fund licences | ~€1M |
| 2. Owner recommendations | 2 | recommends an owner for everything new: tools, requests, inbound email, tasks | Nordics | 2,000 | €300 + €10/employee (~30 staff) | ~€14M |
| 3. Autopilot | 3–4 | approved routes go straight to the owner, founder gets a weekly summary | EU + UK | 10,000 | ~€20/employee (~40 staff) | ~€96M |
| 4. Company routing layer + ledger | 5–7 | the default place where new work finds its owner; anonymised adoption benchmarks sold to funds and vendors, priced per verified adoption | + US | 40,000 | ~€20/employee (~45 staff), plus data | ~€430M + ~€100M ≈ €530M |

40,000 companies is under 3% of the EU's 1.53M firms with 10+ staff plus a similar US base.

**What has to be true at each step:**
- Stage 2 needs owners recommended at 80%+ accuracy.
- Stage 3 needs routes approved 95%+ of the time across the last 20 decisions before Autopilot switches on for that route.
- Stage 4 needs Relay used by every employee, not only the founder. That jump from founder to everyone is the riskiest step on the path.

**Where it breaks:** Rippling's "employee graph" and Microsoft or Slack already hold the org data and could add routing. The answer is the outcome history and the open-source distribution, and both have to be started in year one.

### Traction plan (we have a working product, no customers yet; say so)
Built in one hackathon day: connectors (Slack, Notion, Calendar, GitHub, website), the weekly three-card brief, swipe yes/no, delegation to teammates with a "not mine" correction, worth-switching reports, a Slack bot and an MCP server.
- Weeks 1 to 2: 10 Danish founders from our own network on a free pilot; measure share of cards answered and share of yeses.
- Weeks 3 to 6: target 40% of cards get a yes or no within 48 hours, and one adopted tool per company per month still in use 30 days later.
- Weeks 6 to 10: first 10 paying companies; Demo Day line is "X companies, Y tools adopted, Z% still in use after 30 days".
The metric that matters: **tools adopted and still used after 30 days**, not cards sent.

### Why us
[Fill in: one specific, impressive thing each founder has built or achieved. YC's most important question.]
- Philip works at Atlas People as a research analyst on psychometric scoring (IRT and Bayesian models for the TT38 assessment). Predicting "which role adopts which tool" is the same problem shape as predicting behaviour from sparse, noisy answers; the outcome estimates in the product are already Beta posteriors per role.
- We sell to Danish founders and are Danish founders: we can get ten of them on a call this week.
- [Fill in: technical co-founder, how long the founders have known each other, full-time status.]

### Risks we know about (YC rewards naming them)
- **Trust to read Slack and Gmail.** The assumption most likely to break the plan. Mitigation: read-only scopes, store the extracted problem and date only, EU hosting, show every source. If founders won't connect, start with Calendar and Notion, which are lower risk.
- **Recommendation is not adoption.** MIT NANDA's finding cuts against us too: finding a tool is not using it. That is why the metric is 30-day use, and why delegation, setup briefs and a "not mine" loop are in the first version.
- **Crowded space.** At least five 2026 YC companies attack AI adoption. Our answer is outside-in plus outcome data; if a work-mapping company adds a launch feed, our edge is the adoption history, so we need it early.
- **Denmark is small.** It is the test market, not the market. The product is language-agnostic from day one.

### 60-second Demo Day script (≈140 words; speak slowly)
> We're Relay. Every Monday we tell a founder which three new AI tools fix a problem their team actually has, and hand each one to the right person.
>
> Hundreds of AI tools launch every week. Founders read about them, but nobody connects a launch to the Slack thread where sales said CRM notes take an hour per call.
>
> We do. Connect Slack, Gmail, Notion, GitHub and Calendar. You get three cards: "On 8 December, Mette wrote that CRM notes take an hour. This tool removes that step." Say yes, and it goes to Mette with a setup brief. Say no, and next week changes.
>
> We start in Denmark, where 42% of companies already use AI, the highest in Europe.
>
> Every yes and no tells us which tool gets adopted by which role. No one else has that data.
>
> Relay: AI launches, matched to your team's problems.

### Vertebrae (what an investor should remember)
1. Three new AI tools a week, each tied to a dated problem in your own company.
2. Yes delegates to the right teammate; no teaches the system.
3. The moat is adoption data: which tool sticks with which role.

### Sources
- Paul Graham, "How to Apply to Y Combinator": https://www.ycombinator.com/howtoapply
- Geoff Ralston (2016), "A Guide to Demo Day Presentations": https://www.ycombinator.com/blog/guide-to-demo-day-pitches
- Kevin Hale / YC (2016), "How to Pitch Your Company": https://www.ycombinator.com/blog/how-to-pitch-your-company
- Eurostat (2025), Use of AI in enterprises, isoc_eb_ai, doi:10.2908/isoc_eb_ai: https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20251211-2
- Venture Insights and DI (2026), Startup Barometer 2026: https://www.danskindustri.dk/globalassets/politik-og-analyser/analyser/2026/3/ivarksatterbarometret-2026/startup_barometer_2026_en_di.pdf
- Glean (2026), Work AI Index: https://www.glean.com/work-ai-institute/reports/work-ai-index
- Microsoft (2026), Work Trend Index Annual Report
- WalkMe (2025), State of Enterprise AI Adoption: https://www.walkme.com/blog/enterprise-ai-adoption/
- MIT Project NANDA (2025), The GenAI Divide (summary): https://ppc.land/mit-reveals-95-of-genai-initiatives-fail-as-learning-gap-widens-enterprise-divide
- Comparables: https://www.ycombinator.com/companies/autostep, https://www.ycombinator.com/companies/ontora, BaseFrame launch post (LinkedIn, Apr 2026), https://getwayne.app/, https://www.eli.work/

---

## Product notes (earlier)

## One line
A librarian for a company's AI news: it doesn't build things for you, it finds who already built what you're working on this week, says how it's relevant, suggests one step, and learns from whether you use it.

## The three layers
1. **Founder feed.** A personal brief from Exa, tied to the founder's actual tasks this week (calendar, Notion, manual). Every rating changes the profile, and the next issue lists what changed and why.
2. **Plug-and-play delegation.** The app reads the founder's systems and hands suggestions to the right teammate (CFO, go-to-market, CTO) with a stated reason. Teammates answer "is this yours?", and that answer corrects the routing.
3. **Suggestion to MVP.** A suggestion a teammate says yes to becomes a Claude-drafted spec and a clickable prototype, emailed to them.

## The librarian (`/f/[id]/library`)
For each task this week:
- **Already built:** a GitHub repo of someone who has built something like it (Exa, restricted to github.com).
- **How it's relevant + one suggestion:** written by Claude from the excerpts only. It is a suggestion, nothing is deployed.
- **Anthropic vs OpenAI lens:** what each lab has published on the same problem, side by side, with links.
- **Outcome estimate:** "likely you use it" and "likely Sara (CFO) says yes", as Beta(1,1) posteriors over the founder's own history, with the number of answers shown. No history means 50/50, and the UI says so.
- **Pull-request workflow:** each suggestion is Open until "I'll use it" (merged) or "Won't use" (closed). The answer moves the topic weight and shows up in the next issue's change list. **Rewind** reopens it and restores the exact weight.
- **Send to teammate:** goes through the delegation layer, so layer 3 can turn it into an MVP.

## Demo script (CEO is the evaluator)
The demo company has a CEO (you, judging), a CFO, a go-to-market lead and a CTO. Load the demo team, open the librarian, and walk one task per role: investor update to the CFO, pricing page and outbound to go-to-market, support-ticket agent to the CTO. Merge one, close one, rewind one, send one. Then open the next issue to show what the app learned.

## Who it's for
Companies past 5 to 10 people. With two or three founders everyone does everything; once ways of working are established, the founder's time goes to direction and the app routes the rest.

## What's next (deliberately not built today)
- **Learn each employee's ways of working and processes**, so suggestions fit how a task is actually done.
- **Automation deployment:** turn a merged suggestion into a reviewable change in the team's systems (a real PR against their repo or workflow) with one-click rewind.
- **Outcome estimates across companies:** a hierarchical model that borrows strength across similar teams and roles, instead of one founder's history.
- **Model-comparison lens on demand:** run the same task through Claude and GPT and show where their answers and decisions differ.

## Why it compounds
Every "use / won't use", every teammate "yes / not mine" and every rewind is a labelled example of what this team acts on. The feed, the routing and the estimates all get better from the same signal, and that history stays with the company.
