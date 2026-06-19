---
id: 0003
title: Immutability is enforced at the merge gate, not merely requested
status: accepted
date: 2026-06-19
reversibility: one-way
feature: enforcement
supersedes: null
superseded_by: null
---

## Constraint
The immutability guarantee ([[0001]]) must be *verified at merge time*. An unverified guarantee is
indistinguishable from no guarantee.

## Decision
`validate.mjs` diffs each record against the PR base and fails CI if an `accepted` record's content
changed by anything other than a permitted supersede transition (status → `superseded-by-NNNN` /
`deprecated`, plus its `superseded_by` line). CI runs it on every pull request.

## Why
"Please don't edit accepted records" is unenforceable; humans and agents will edit in good faith and
break the snapshot silently. The whole value proposition — *records you can trust because they never
change* — collapses without a gate. The reasoning lives here because the code shows the diff logic
but not *why* enforcement has to sit at the merge boundary rather than be left to reviewer discipline.

## Reversibility & blast radius
**One-way** as a commitment. The *mechanism* (a Node diff script) is freely replaceable — that part
is two-way. But the *commitment to enforce at the merge gate* is load-bearing: drop it and every
"immutable" claim in the repo silently becomes unverified, and the trust other tooling and readers
place in records evaporates.

## Alternatives
- **Reviewer discipline only** — rejected; relies on every reviewer catching every silent edit.
- **A pre-commit hook** — useful but bypassable (`--no-verify`); not a gate. Kept as optional, not the guarantee.

## Consequences
- Fixing a typo in an accepted record requires a superseding record — friction by design.
- The check needs git history (`fetch-depth: 0` in CI) to diff against the base.
