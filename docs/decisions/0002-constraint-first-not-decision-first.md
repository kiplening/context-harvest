---
id: 0002
title: Records lead with the constraint, not the decision
status: accepted
date: 2026-06-19
reversibility: one-way
feature: record-model
supersedes: null
superseded_by: null
---

## Constraint
A record must capture only what the code cannot regenerate. Everything reproducible from the code is
out of scope by definition.

## Decision
The template and every record lead with a **Constraint** section (the durable invariant) and treat
the **Decision** as a disposable snapshot of how that constraint was satisfied. Every record also
carries a `reversibility` flag and, for one-way doors, an explicit blast radius.

## Why
The code already encodes the decision's *content* — the partition key, the schema, the boundary are
all right there. What the code cannot show is (1) the **constraint** behind the choice and (2) the
fact that a given line is **load-bearing** rather than incidental; both look identical in code.
Recording the constraint makes the decision **re-derivable**; recording only the decision freezes an
answer whose question has been forgotten. Hence: constraint first, decision second, irreversibility
flagged.

## Reversibility & blast radius
**One-way.** The template, the `/harvest` skill, the worked example, and the validator's recommended
sections all assume this structure. Changing the shape would orphan the structure of every record
already written against it.

## Alternatives
- **Classic ADR (Context / Decision / Consequences)** — familiar, but decision-first and silent on
  reversibility, so it preserves the part code already has and omits the part it doesn't. Rejected.

## Consequences
- Authors must do the harder work of naming the underlying invariant, not just stating the choice.
- Records read as "why this must be true" rather than "what we picked", which is the point.
