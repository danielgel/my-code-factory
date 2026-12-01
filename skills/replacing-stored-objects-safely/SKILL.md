---
name: replacing-stored-objects-safely
description: Use when an API route stores an object that a later upload replaces or a background sweep removes (a per-user copy, a checkpoint, a "current version" pointer row naming a blob), when a route locks a row with SELECT ... FOR UPDATE and also checks another table, when bytes can arrive through a presigned upload URL after their row changes, or when sizing a cleanup budget or a per-object cap; also when client code deletes an object as a side effect of another delete. Symptoms: a pointer naming deleted bytes, orphaned objects in S3/R2/GCS, a claim that vanished, a job stopped by a cleanup, an active user refused by a quota.
---

# Replacing stored objects safely

## Overview

A replaceable stored object has three moving parts: a pointer row, the version rows, and bytes in
object storage that can arrive late (a presigned PUT goes straight to the bucket and tells the
server nothing). Races come from changing one of the three without the other two. Hold four
invariants and they disappear.

## The four invariants

1. **Lock, then read.** Statement one locks the pointer row and selects only that row's own
   columns. Statement two, issued after the lock is granted, reads every other table the decision
   needs (liveness of a claim, counts, limits). In PostgreSQL's READ COMMITTED, a statement that
   waits on `FOR UPDATE` re-reads the locked row once it is released but keeps its **original
   snapshot** for everything else, so `SELECT ..., EXISTS (SELECT ... FROM other) ... FOR UPDATE`
   silently decides on stale data. A count beside the lock counts the world as it was before the
   blocking transaction committed, which is how two people take the last seat.
2. **Retire under the lock, remove after.** Inside the locked transaction, mark the replaced
   version and any abandoned in-flight version as retired. A commit refuses a retired candidate.
   Remove bytes only after the transaction commits. Before moving the pointer, ask the store
   whether the candidate's bytes exist (a `HEAD`, outside the transaction). Trust a "has blob" flag
   only when the store cannot answer: a flag an earlier upload set is not proof of these bytes.
3. **Keep the locator.** Never hard-delete a version row while bytes for it can still arrive.
   Keep it until its server-clock registration time plus the longest upload URL lifetime plus a
   margin; the sweep then removes the bytes again and deletes the row. A proxied upload route
   refuses a retired version and removes what it wrote when its row is gone.
4. **Size against the expected rate.** A quota counts only current + in flight + in grace, never
   rows waiting for the sweep. A per-tick sweep budget is shared across passes, serves work that
   still holds bytes first, reserves for a starved pass only as many as it has due, and spends
   leftovers. Write the steady-state row count at the expected update rate next to each limit.

Also: mark a pending item settled only on evidence that its follow-up actually landed.

## A client deleting an object as a side effect

When client code deletes an object because something else was deleted (a backup with its job, a
result with its receipt), use a cleanup route that refuses when the object is in use and stops
nothing. Do not reuse the person's own "delete" route: a user-initiated delete often cascades
(cancels jobs started from the object), and a cleanup through it can kill work somebody else
started. Treat "in use" as "kept" and say so on screen. Test it with a live job using the object:
the job is still running afterwards.

## When a plan says otherwise

A plan step like "then hard-delete the previous row and its blob" or "check the claim with
`EXISTS (...)` in the locking select" is a plan defect. Implement the invariants and say so in your
report. Do not ship the literal instruction.

## Tests that prove it

| Invariant | Test |
|---|---|
| Lock, then read | A raw client holds the row `FOR UPDATE`, inserts the competing row, and commits once `pg_blocking_pids()` shows the request waiting; the request sees the new row |
| Retire, remove after | Two concurrent commits with the first blob removal gated; the pointer never names removed bytes |
| Keep the locator | An upload held open lands after its version was superseded; its bytes are still reachable through the row until the sweep removes them |
| Size against rate | Several update cycles at the expected rate never hit the quota; a backlog larger than the budget still frees bytes every tick |

## Common mistakes

- Writing "lock first, check second" in a comment above a single statement that does both.
- `DELETE FROM objects WHERE id = $previous` inside the commit transaction.
- Removing other versions after releasing the lock without marking them retired first.
- A boolean "pass 3 has work" probe that reserves a fixed share of the sweep budget.
