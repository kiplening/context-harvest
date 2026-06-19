---
id: {{id}}
title: {{title}}
status: proposed            # proposed | accepted | superseded-by-NNNN | deprecated
date: {{date}}
reversibility: {{reversibility}}   # one-way (load-bearing, costly to reverse) | two-way (cheap to undo)
feature: {{feature}}
supersedes: null           # NNNN if this replaces an earlier record
superseded_by: null        # set only by the record that later replaces this one — do not edit otherwise
---

## Constraint
<!-- The invariant that must stay true no matter how the code is rewritten. This is the durable
     thing; the Decision below is just how you satisfy it today. If there is no real constraint
     (a pure two-way-door choice), this record probably should not exist — see the README "gate". -->

## Decision
<!-- The answer, in one or two sentences, active voice. The code already shows THIS — you are
     recording it only to attach the why and the warning label below. -->

## Why
<!-- The reasoning that does NOT live in the code: the constraint that forced it, the trade-off.
     If you weighed nothing, say "none evaluated" — that honestly signals a quick pick. -->

## Reversibility & blast radius
<!-- one-way: WHY it is costly to reverse, and WHAT now assumes it — the load-bearing parts a
     future editor cannot see in the code. This warning label is the whole point of the record.
     two-way: note it is cheap to undo, and reconsider whether it is worth a record at all. -->

## Alternatives
<!-- Optional. "None evaluated" is a valid, useful entry. -->

## Consequences
<!-- What this commits you to, including the bad parts you knowingly accepted. -->
