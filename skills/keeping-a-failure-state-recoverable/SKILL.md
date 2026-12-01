---
name: keeping-a-failure-state-recoverable
description: Use when code turns a capability off after an I/O, storage, disk-full, quota or network error and keeps that in a field or flag (read-only, paused, refused, disabled, degraded, circuit open); when something stays read-only, paused or refused after its cause is gone; or when an error is stored in a struct and never logged.
---

# Keeping a failure state recoverable

## Overview

A state entered on an error is only as good as its exit. A typical failure: a write-ahead journal
records its first `ENOSPC` and keeps it for the life of the process. The disk fills for a few
minutes and is freed, but the component stays read-only until restart, prints nothing, and tells
the user to "repair storage and retry", which cannot work because the retry path returns the
stored error. Every part of the contract below was missing, and the first two are the ones a
careful design still leaves out.

## The contract

A failure state that disables a capability has all five parts, each with a test:

| Part | What it is | Missed when |
|---|---|---|
| **Exit with no traffic** | A retry driven by a timer the component already runs (a tick, a heartbeat), not only by the next call | Recovery waits for "the next successful write", the caller that failed is now idle, and nothing ever writes again |
| **Fresh resource on retry** | The retry reopens what failed (a new file, a new connection, a new handle) and counts only a full open-and-sync as success | It retries on the handle that failed, which may be closed or poisoned for good |
| **Every way back clears it** | Each explicit restart, reconnect or "try again" path retries at once (no backoff) instead of returning the stored error | A restart path begins with `if (this.err) return this.err`, so the advice that names it does nothing |
| **Both edges reach readers** | Failure *and* recovery each notify observers (a buffered-by-one signal or an event loop, never a one-shot `close(ch)` or a `once` listener), carrying the current state rather than the event | Observers can announce the failure but never its end, so the UI stays locked after the component recovered |
| **Cause logged where set** | One log line when it fails and one when it recovers, through the same logger the neighbouring components use | The error lives in a field and only a counter leaves the process |

Keep a backoff between automatic retries (for example 5 s) so a resource that is still failing is
not probed on every tick, and count episodes, not attempts: a failed retry is not a new failure.

## Tests that prove the exit

- **Fail, then wait with no further calls**, and assert the capability returns once the cause is
  removed. This is the test that catches a missing timer.
- **Still broken:** a retry while the cause holds keeps the state and does not increase the failure
  count (an unwritable directory is an easy way to hold the cause; skip on platforms without Unix
  permissions).
- **Each named way back** clears the state immediately.
- **Existing tests that assert the failed state** must set the retry backoff very long (an hour), or
  a loaded CI machine lets the component recover before they assert.
- **The reader** obeys the recovery edge: a client test that sends the "recovered" notice and
  asserts the control unlocks.

Run each test against the unfixed code first. With only the new fields added as an inert stub,
all of them should fail.

## The sentence the person reads

Name the cause when it is known (`ENOSPC`, `EDQUOT`, and on Windows `ERROR_DISK_FULL` /
`ERROR_HANDLE_DISK_FULL`) and promise only what the exit actually does ("comes back by itself once
space is freed"). See `writing-error-and-recovery-copy`.

## Common mistakes

- Listing "idle instances stay stuck" as a known gap instead of adding the timer retry.
- Deleting or replacing the record of what was written without asking what reads it back. A
  journal can drop old segments only if nothing reads them; a store with a reader needs a recovery
  that keeps it consistent.
- Notifying observers from inside the lock. Signal a buffered channel under the lock and send from
  the observer side.
