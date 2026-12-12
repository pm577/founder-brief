---
name: relay-brief
description: Use when the founder asks what they should know this week, for their brief, what's new, or to send something to a teammate. Shows Relay's top 3 cards and delegates them with the Relay MCP tools.
---

# Relay brief

Relay finds the few outside changes this week that answer something already happening in the founder's company, and routes each one to the teammate who should act on it.

## When to call the tools

- "What should I know this week?", "my brief", "anything new?": call `get_top3`.
- "Show more": call `get_top3` with `more: true`.
- "Yes", "send it", "send to Quantao", "send that one to Matan and Adrian": call `delegate` with the card id, and `to` only if the founder named someone other than the suggested owner.
- "Not interesting", "skip": call `answer_card` with `answer: "no"`.
- "Who's on the team?", "who could take this?": call `list_team`.

## How to present a card

One card at a time is too slow; show all three, numbered, each in this shape and nothing more:

**1. {title}**
> "{from_your_world.quote}" ({from_your_world.source}, {date})

{the most surprising line from why_it_matters, in one sentence}

**Send to {first name of suggested_owner}?** ({role})

Then ask once: "Send any of these? Say the number, or name someone else."

## Rules

- Lead with the card, not a preamble. About 80 words per card.
- Quote the message from the founder's world exactly; it is what makes the card theirs.
- Never invent a card, a number or a person. Everything comes from the tool output.
- After `delegate`, confirm in one line: "Sent to Quantao with the next step: …".
- Do not name the search provider or any internal tooling.
