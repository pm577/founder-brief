# Product log (head of product, 12 Dec 2026)

Priorities come from the jury first (Alexander Thorup, Alexey Taktarov / molefrog, Fabian Kerj), the three Fabian personas second. Each round: re-walk the demo on main, re-score, ship the top safe fix.

## Scorecard

| Round | Main at | Thorup | molefrog | Fabian | Change shipped |
|---|---|---|---|---|---|
| 0 | 2d0b14e | 6 | 6 | 7 | baseline |
| 1 | #63 | 7 | 7 | 8 | honest connector count, copy matches cards, engineer-weeks, stage Q&A |
| 2 | #64, #65 | 7 | 7 | 8 | fictional quotes say "Sample message"; "Who are we missing?" on team step |
| 3 | this PR | 8 | 7 | 8 | done screen names the 30-day "still using it?" check per teammate |

## Open objections (ranked)
1. **Thorup:** "What has anyone adopted?" Round 3 makes the 30-day check visible in the product; the pitch answer is the pilot metric. Next: none safe in code.
2. **molefrog:** "Is it live or a replay?" Answer on stage: any other name runs live. Next safe fix: none; don't build live connectors before 13:30.
3. **Fabian:** "We work in Discord." Say it renders in Slack, web and MCP; Discord next. Pessimistic Fabian: invented customers (fixed in #64).

## Backlog (after the hackathon)
- Discord renderer for the card (same shape as Slack).
- Real 30-day follow-up message to each teammate, logged as the adoption outcome.
- Live connectors (OAuth) replacing the front-end-only connect step.
