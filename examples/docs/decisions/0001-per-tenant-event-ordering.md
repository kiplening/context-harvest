---
id: 0001
title: Partition the event stream by tenant, not by event-type
status: accepted
date: 2026-06-19
reversibility: one-way
feature: multi-tenant-event-bus
supersedes: null
superseded_by: null
---

## Constraint
Events for a single tenant must be processed in the order they were produced. Per-tenant total
ordering is a hard product requirement — downstream workflow steps depend on it.

## Decision
Partition the event stream by `tenant_id`.

## Why
The constraint above is the deciding factor: partitioning by event-type (the "obvious" choice)
gives no ordering guarantee *within* a tenant's workflow, because one tenant's events spread across
many type-partitions and race. Tenant partitioning is the only option that satisfies the ordering
constraint without a global lock. The code shows *that* we partition by tenant; it cannot show that
**ordering is the requirement** and type-partitioning was rejected for breaking it.

## Reversibility & blast radius
**One-way.** Consumers, the offset/commit model, and all downstream per-tenant state assume
tenant-partitioned ordering. Re-partitioning later is a stop-the-world migration with a full replay,
not a config change. Before touching the partition key, read this record — it is a load-bearing wall.

## Alternatives
- **Partition by event-type** — simpler and more even, but breaks per-tenant ordering. Rejected.
- **Single stream, no partitions** — preserves ordering but won't scale past our throughput target. Rejected.

## Consequences
- A hot tenant can create a hot partition. Accepted until it is an actual problem.
- `tenant_id` must be present on every event, forever.
- Re-partitioning requires a migration + replay.
