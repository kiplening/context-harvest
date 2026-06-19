# context-harvest

A small, enforceable workflow for the one documentation problem agentic coding makes worse:
**the decisions die with the session.** You converse with an agent, make dozens of micro-decisions —
"use X not Y because Z", "we punted on auth", "this must stay ordered per tenant" — and none of it
lands anywhere. The code keeps the *result*; the *reasoning* evaporates when the chat closes.

context-harvest captures only the part the code **can't** regenerate, as dated, immutable,
append-only records — and enforces the rules in CI so they don't rot.

---

## The principle

After a feature ships, **the code is the source of truth** for *what* and *how*. Hand-maintain only
what the code cannot reproduce:

1. **Intent** — why this exists.
2. **Constraints / invariants** — what must stay true however the code is rewritten.
3. **Irreversible commitments** — the one-way-door decisions that calcify.

Everything else is either reproducible from the code or cheap to redo. Don't preserve it.

### The hierarchy

> **Constraints > decisions. Irreversible > reversible.**

- Most decisions are **two-way doors** — cheap to undo. Don't record them; you'll just re-decide from
  current reality when the time comes. Recording them buries the signal.
- A few are **one-way doors** — data model, public/event contracts, auth boundaries, concurrency
  model. These calcify and matter for years.
- Even for those, **record the constraint, not the decision.** "Per-tenant ordering is required"
  outlives "we partitioned by tenant". Capture the constraint and the decision is *re-derivable*;
  capture only the decision and you've frozen an answer whose question you've forgotten.

### Why "irreversible decisions" still aren't in the code

The decision's *content* is in the code — the partition key is right there. Two things are not:

1. **The why** — the constraint it serves. Code shows the mechanism, never the requirement.
2. **The weight** — that the line is *load-bearing*. Code cannot distinguish a deliberate invariant
   from an incidental choice; they look identical. Nothing warns the next editor "this is a one-way
   door". So a record's real job is to attach the **why** and the **warning label**.

---

## The gate — what to actually write down

Record an item only if **both** are true:

1. Someone will later ask **"why is it this way?"** and **fail to answer from the code alone**, and
2. It encodes a **constraint/invariant** or an **irreversible** commitment.

Not "did I weigh alternatives?" — the gate is the *future question*, not the *past deliberation*.
"No alternatives evaluated" is a perfectly valid record: it honestly signals a quick pick and invites
revisiting. A good harvest is **3–10 records, not an essay**.

---

## Use it in your repo

### 1. Install (one command)

From anywhere, point the installer at your repo:

```bash
bash /path/to/context-harvest/install.sh /path/to/your-repo        # core workflow
bash /path/to/context-harvest/install.sh /path/to/your-repo --ci   # …plus a GitHub Actions gate
```

That copies `scripts/` + `templates/` into your repo, creates `docs/decisions/` with an index, and
appends a decision-records section to your `CLAUDE.md` so the next agent session loads them. It's
idempotent — safe to re-run. Requires Node ≥18; no `npm install`.

### 2. Per feature: capture → index → validate

```bash
cd /path/to/your-repo

# In Claude Code, just run the /harvest skill — it drafts the records from the session.
# Or by hand, one record per constraint / one-way-door decision:
node scripts/new.mjs "Partition events by tenant" --reversibility one-way --feature event-bus
#   …fill in the template, constraint-first…

# Then, in the SAME PR as the code:
node scripts/index.mjs   --dir docs/decisions
node scripts/validate.mjs --dir docs/decisions
```

That's the whole loop. Everything below is *why* it's shaped this way.

---

## The workflow

| Step | Tool | What it does |
|------|------|--------------|
| **Harvest** | `/harvest` skill | Agent re-reads the session and drafts records of *only* what code can't say |
| **Record** | `scripts/new.mjs` | Scaffolds the next numbered, dated record from the constraint-first template |
| **Index** | `scripts/index.mjs` | Regenerates `docs/decisions/README.md` (`--check` to verify) |
| **Validate** | `scripts/validate.mjs` | Structure + supersede integrity + index freshness + **immutability** |
| **Enforce** | `.github/workflows/validate.yml` | Fails the PR if an accepted record was edited instead of superseded |

### Immutability, enforced

You never edit an `accepted` record. When a decision changes, write a **new** record:

```
status: superseded-by-0012      # on the old record (0007)
supersedes: 0007                # on the new record (0012)
```

`validate.mjs` diffs every record against the PR base and **fails** if an accepted record's content
changed in any other way. "Not updated" becomes correct behavior, not rot — see
[`docs/decisions/`](docs/decisions/), where this repo records its own decisions under its own rules.

---

## The record format

```markdown
---
id: 0007
title: Partition events by tenant            # the answer, not the topic
status: accepted                              # proposed | accepted | superseded-by-NNNN | deprecated
date: 2026-06-19
reversibility: one-way                        # one-way | two-way
feature: event-bus
supersedes: null
superseded_by: null
---

## Constraint     — the invariant that must stay true however the code changes
## Decision       — the answer (the code already shows this)
## Why            — the reasoning that is NOT in the code
## Reversibility & blast radius  — for one-way doors: what now assumes this
## Alternatives   — optional; "none evaluated" is valid signal
## Consequences   — what this commits you to, including the bad parts
```

---

## Two ways this fails (avoid both)

1. **Capturing everything.** Signal buried, folder ignored, log rots. Be ruthless — only what code
   can't say. Apply the gate.
2. **Promising to maintain it.** You'll lose that bet. Immutability-by-design makes staleness
   harmless instead, so there's nothing to keep in sync.

**One line:** *Let the code own the what and how. By hand, keep only the constraints and the
irreversible commitments — dated, immutable, in-repo, fed to the next session.*

## License

MIT
