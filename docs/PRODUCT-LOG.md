# Product log (head of product, 12 Dec 2026)

Priorities come from the jury first (Alexander Thorup, Alexey Taktarov / molefrog, Alex Morgan), the three Alex personas second. Each round: re-walk the demo on main, re-score, ship the top safe fix.

## Scorecard

| Round | Main at | Thorup | molefrog | Alex | Change shipped |
|---|---|---|---|---|---|
| 0 | 2d0b14e | 6 | 6 | 7 | baseline |
| 1 | #63 | 7 | 7 | 8 | honest connector count, copy matches cards, engineer-weeks, stage Q&A |
| 2 | #64, #65 | 7 | 7 | 8 | fictional quotes say "Sample message"; "Who are we missing?" on team step |
| 3 | #68 | 8 | 7 | 8 | done screen names the 30-day "still using it?" check per teammate |
| 4 | #70, #71, #73, #75 | 8 | 8 | 8 | Discord view and delivery choice (#73) answer Alex; Relay Wrapped share card on the done screen |
| 5 | #69, #74, #76 + this PR | 8 | 8 | 8 | delegation paragraph in PITCH.md and doc; pricing line reconciled (free brief, paid hand-offs) |
| 9 | this PR | 9 | 9 | 9 | vla.cpp (stretch: deployment, not data) swapped for the Robotics Center Index market card to Maja; Machinery card leads with the notified-body requirement and the 2028 AI deadline |
| 8 | #80 | 9 | 9 | 9 | Exa-backed rewrites: LeRobot (88,808 LeRobot datasets, 8,907 accounts), vla.cpp (bit-identical actions = no re-validation), LoongForge (Ego2Dex human video → robot demos), podcast (Innodata entering robot-data QA); Rerun MCP reads Contoso Robotics labels, SmolVLA invisible gripper flips, HumanWAM 81% model-estimated labels |
| 7 | #79 | 8 | 8 | 7→8 | LeRobot card rewritten for surprise: concedes engineers know the release, leads with the channel and the second buyer (safety teams) |
| 6 | #77 | 8 | 8 | 8 | craft pass for molefrog: Settings back on the top bar beside Autopilot, card dates read "10 Dec" not "2026-12-10" |

## Open objections (ranked)
1. **Thorup:** "What has anyone adopted?" Round 3 makes the 30-day check visible in the product; the pitch answer is the pilot metric. Next: none safe in code.
2. **molefrog:** "Is it live or a replay?" Answer on stage: any other name runs live. Next safe fix: none; don't build live connectors before 13:30.
3. **Alex:** "We work in Discord." Say it renders in Slack, web and MCP; Discord next. Pessimistic Alex: invented customers (fixed in #64).

## Relay Wrapped (round 4)
Placement: done screen, under the hand-offs, because that is the only moment the founder has a finished month to show. Copy says "handed to the team", not "adopted": at month end we know what was sent, not what stuck. Hours stay labelled "Relay estimate". Actions: Post on X (prefilled), Post on LinkedIn (prefilled feed share, text also copied), Copy text. Loop to measure: founders who post, and signups from the post link (needs a public link, not built).

## Backlog (after the hackathon)
- Wrapped as an image (og:image per month) with a public link, so the post carries a click-through.
- Discord renderer for the card (same shape as Slack).
- Real 30-day follow-up message to each teammate, logged as the adoption outcome.
- Live connectors (OAuth) replacing the front-end-only connect step.
