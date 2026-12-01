---
name: managing-client-async-state
description: Use when writing or changing a React hook, store, poll, refetch trigger (focus, interval, visibility), cache, memoised promise, once-only guard, socket handler or IPC listener in a client app; or when a control flickers disabled, a form unmounts while someone is typing, a row vanishes on a slow refresh, a state never clears, or React StrictMode breaks a live connection.
---

# Managing client async state

## Overview

A client mostly mirrors state owned by other processes: the API, a background service, another
device. The recurring bug has one shape: a reader treated "not answered yet", "this refresh
failed" or "absent from this listing" as a fact about the other process.

**Before rendering on a value, say when it is unknown, when it is false, and who may change it.**

## Rules

| Rule | What goes wrong without it |
|---|---|
| A refetch never returns a hook to its "not answered yet" state once it holds an answer. Only a key change or a refresh the person asked for may | A focus refetch flips a filled-in form to disabled for a moment, or a spinner replaces content on every poll |
| Nothing that holds typed input mounts on the result of an in-flight read | A background refresh unmounts the input and the person loses what they were typing |
| A cache of another process's state drops a row only on proof it is gone. A dial error or a timeout is not absence | A row vanishes on one slow refresh and reappears on the next |
| A long-lived thing (a socket, a scroll position, a "done" flag) hanging off a polled collection is latched | A list that omits an item for one poll ends the item's connection |
| Signed out is its own state, never "first run" | A signed-out user is shown onboarding |
| A once-only guard remembers the **promise**, not the name. A `Set` plus an early return never clears after a failure | One failed attempt blocks every retry for the life of the page. Fix the shape everywhere it appears, not only where it was reported |
| Socket and effect handlers are gated on their effect still being alive | Under StrictMode the first effect run's socket closes late and paints "disconnected" over the live replacement |
| A memo recomputed by StrictMode reuses its claim; only navigation or a real unmount releases it | A dev-only double render revokes a lock or a lease the live component still needs |
| Two IPC or message channels have no ordering between them | Code assumes channel A's message arrives before channel B's and breaks under load |
| A debounce has a ceiling, and invalidation follows an event's **effect**, not its arrival | A timer that every event resets can be starved forever. "Output arrived" is not "the screen changed" |
| A narrower re-read keeps the side effects the wide read had | Replacing a broad `GET /items` with a targeted read silently drops the server-side reconciliation that `GET /items` also triggered |
| A page event resets or redials only when it is evidence about what it resets | Every `visibilitychange` tears down a healthy connection that was heard from a second ago |
| A state derived from a time window needs something that re-reads it when the window closes | "Live" stays live forever after the process behind it exited, because nothing re-renders at the deadline |
| A count that refreshes keeps its last value; a placeholder appears only before the first answer | Counters flash "-" on every refresh |
| A gate choosing between a loading frame and content reads a first-load fact, never an in-flight one | A timer-driven refetch swaps the whole pane to a skeleton |
| Background list changes are not navigation | A list update moves the reader away from the item they had open |
| Module-level state gets a reset export and a `beforeEach` | Tests inherit state from earlier tests and pass or fail by order |
| `null` and `undefined` are different contracts: use `??`, never `\|\|`, and do not normalise with `?? null` before an `!== undefined` check | The check becomes constant and the "not sent" case is never seen |
| An `unref`ed timer or handle cannot be the only thing holding a promise open | In Node the process exits with the promise pending |
| A cache of *interpreted* data is versioned on the code that interprets it, not only on its shape | A parser fix ships and every client keeps showing the old interpretation |

## Before adding a refetch trigger

0. Check the trigger does not already exist. Copy an existing throttled focus-refetch rather than
   adding a second listener.
1. Grep every reader of the hook's unknown state.
2. For each, write down what it draws while unknown. If that is a disabled control, an empty list
   or an unmounted input, the trigger must not reset to unknown.
3. Test with responses slower than the refresh interval, and with the first response still
   pending when the second trigger fires.

## Testing

Drive the real transport where the bug lives: a renderer retry through the real main-process or
service-worker guard, a send through the real connection hook while discovery swaps the adapter
mid-start. A store test over a fake bridge cannot see the real process refuse. For connection
lifecycle changes, test a real page hidden and shown against a real server, with and without the
server sending in between.
