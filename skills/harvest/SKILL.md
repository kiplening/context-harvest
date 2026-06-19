---
name: harvest
description: End-of-feature decision harvest. Use at the end of a feature, change, or work session to capture what the code CANNOT regenerate — constraints, invariants, and irreversible (one-way-door) decisions — as dated, immutable, append-only records in docs/decisions/. Triggers include "harvest decisions", "capture the decisions", "record the why", "write ADRs for this", "document the decisions we made", and "what should we write down about this feature".
---

# Harvest

Capture, **before the session ends**, the small set of things a future reader (human or agent)
will need and **cannot get from the code**. The code is the source of truth for *what* and *how*.
You are recording only *why* and *which lines are load-bearing*. You witnessed every decision in
this session — including the ones the user only said in chat and never wrote down. Those are the
gold, and they vanish when the session closes. Harvest them now.

## The gate — apply ruthlessly

Record an item ONLY if BOTH hold:

1. Someone will later ask **"why is it this way?"** and **fail to answer from the code alone**, and
2. It encodes a **constraint / invariant** OR an **irreversible (one-way-door)** commitment.

Skip: forced or obvious choices, reversible (two-way-door) decisions, anything the code already
makes plain, and the step-by-step implementation plan (that was scaffolding for the build).
A good harvest is usually **3–10 records, not an essay**. When unsure, do NOT record — noise buries
the signal, and a bloated log rots into something nobody reads.

## Steps

1. **Locate the store.** Ensure `docs/decisions/` exists with `0000-template.md` and a `README.md`
   index. If missing, copy `0000-template.md` from this skill's `../../templates/` (or the
   context-harvest repo) and create the directory.
2. **Scan the session.** Re-read this feature's conversation end to end. List every decision,
   constraint, assumption, and deliberate punt — especially the verbal ones never written down.
3. **Filter with the gate.** Drop everything that fails. For each survivor, find the underlying
   **constraint** (the durable invariant), not just the decision (the disposable implementation of it).
4. **Classify reversibility.** Mark each `one-way` or `two-way`. For one-way doors, write the
   **blast radius**: what now assumes this, so a future editor knows it is a load-bearing wall and
   not a line they can casually change.
5. **Write records.** For each kept item run
   `node scripts/new.mjs "<title stated as the answer>" --reversibility one-way --feature <area>`,
   then fill the template **constraint-first**. Keep `status: proposed` until the change is
   accepted/merged, then set `accepted`.
6. **Never edit accepted records.** If this feature changes an earlier decision, write a NEW record
   with `supersedes: NNNN` and set the old record's status to `superseded-by-<new id>`. CI enforces this.
7. **Reindex & validate.** Run `node scripts/index.mjs --dir docs/decisions` then
   `node scripts/validate.mjs --dir docs/decisions`. Fix anything flagged.
8. **Land it in the same PR** as the code, so it is reviewed while still true.

## Writing tips

- Title is the **answer** ("Partition events by tenant"), not the topic ("Event partitioning").
- "No alternatives evaluated" is a valid Why — it honestly signals a quick pick and invites revisiting.
- Keep **Constraint** and **Why** to a few sentences. If a record grows past half a page, it is two records.
- Record the **constraint**, not the decision, wherever you can — the decision is re-derivable from
  the constraint, but not the reverse.
