# Founder brief: pitch notes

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
