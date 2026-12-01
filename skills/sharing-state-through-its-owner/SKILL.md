---
name: sharing-state-through-its-owner
description: Use when one process (a UI app, a CLI, a sidecar, a second service) needs data another process owns and persists, such as an event or outbox log, a list or settings file, or schedule state; when a plan says to read, drain, rename or truncate a file in another process's data directory; or when implementing a "reset" or "remove all" of state a background service keeps. Symptoms: events delivered twice or lost, a list that silently empties after the owner changes its format, work redone right after a reset.
---

# Sharing state through its owner

## Overview

A long-running service usually writes its files with read, modify, write a temp file, rename. Any
second party that reads, renames or truncates those files races that sequence, and an atomic
rename on the second party's side does not help: the owner's next write is built from what it read
before the rename and puts the taken lines back. If the two processes already talk (a local
socket, an HTTP API, IPC), use that.

## The rule

The other process reads nothing from the owner's data directory. Everything crosses the owner's
interface:

| Consumer needs | Shape |
|---|---|
| Events to deliver exactly once (outcomes, analytics, notifications) | A command that returns the pending events and clears them under the owner's own lock. The owner puts them back if writing the reply fails |
| A list the owner keeps (pinned, excluded, settings) | Fields on a record the owner already sends, or a command that returns the list |
| A change to that state | A command on the owner's interface, never a write by the consumer |

The owner's file remains its own restart memory and its format stays private.

## When a plan says otherwise

"Drain `events.ndjson` from the app: read it, send each line, truncate" or "read the `keep` array
from `state.json`" is a plan defect. Add the command or the field to the owner's interface and say
so in the report.

## Resets keep what they have seen

A "remove all" or reset clears due times, copies and allocated ids, and **keeps the last-observed
markers** (the timestamp or sequence of the last input processed). Without them, the next cycle
treats an old input as new and redoes the work the person just removed. Keeping the marker is
enough; a separate "disabled" tombstone is not needed. A reset of one record looks like:

```go
state.Items[key] = Item{LastSeenAt: old.LastSeenAt} // nothing else survives
```

## Tests that prove it

- Interleave many owner writes with consumer takes; assert every event arrives exactly once.
- A source test asserting the consumer references no file in the owner's data directory.
- Reset, run one more cycle with no new input, and assert no work is done.

## Common mistakes

- "Rename is atomic, so no line is lost": the owner's read-modify-rename re-adds them.
- Reading the owner's private file "read-only": the format belongs to the owner, and only the
  consumer's tests would notice it changing.
- Clearing whole records on reset, including the markers that prevent rework.
