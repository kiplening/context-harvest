---
id: 0001
title: Records are append-only and immutable; change happens by superseding
status: accepted
date: 2026-06-19
reversibility: one-way
feature: record-model
supersedes: null
superseded_by: null
---

## Constraint
A decision record must remain a faithful snapshot of the moment it was written. Readers — human and
agent — rely on it never silently changing meaning under them.

## Decision
Records are append-only and immutable. You never edit an `accepted` record; when intent changes you
write a NEW record with `supersedes: NNNN` and set the old one's status to `superseded-by-<new id>`.

## Why
A "living" document carries an implicit promise — *this is current* — and breaks that promise the
moment it goes stale, becoming actively misleading. A dated, immutable snapshot makes no such promise
and therefore can never be wrong: it is a record of a moment, not a claim about now. The code stays
the source of current truth; records are the archaeological layers of *why*. This is the choice that
lets us never have to "keep docs in sync" — staleness becomes harmless by construction.

## Reversibility & blast radius
**One-way.** The entire toolchain assumes it: the immutability check in `validate.mjs`, the supersede
chain, the CI gate, and every record's stable id all depend on records not mutating. Abandoning
immutability would invalidate the guarantee every existing record relies on.

## Alternatives
- **Living, maintained docs** — the conventional approach. Rejected: they rot, and a rotted doc that
  still claims to be current is worse than no doc.

## Consequences
- The record count only grows; you follow supersede chains to see history.
- You cannot fix even a typo in an `accepted` record without superseding it. Accepted trade-off — the
  cost of an honest, never-lying snapshot.
