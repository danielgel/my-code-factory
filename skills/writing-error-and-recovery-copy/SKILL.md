---
name: writing-error-and-recovery-copy
description: Use when writing or changing an error message, a refusal, a blocked or disabled control, "try X instead" advice, a command printed inside an error, an empty or waiting state, or any copy that tells a person what to do next; also when removing a banner or caption because a tooltip "already says it", or when a mechanism hands a decision to a person.
---

# Writing error and recovery copy

## Overview

A refusal is a state with an owner. Shipping it means shipping three things: the sentence that
names the state, the control that gets out of it, and proof that the control works in the exact
state the refusal fires on. Refusals that are each correct alone are often a trap in sequence:
the advice of one leads straight into another.

## Rules

0. **Find the existing refusal for this state first.** Most codebases already refuse the common
   states somewhere (a dirty working tree, a missing permission, a full quota), often with hard-won
   ordering between checks. Extend that one. Do not add a second refusal for the same state.
1. **The remedy must exist where the message is read.** Before keeping "do X instead", find the
   control that does X in every client that shows the message (CLI, web, desktop, mobile). Gate
   copy that names a way out on that way out existing for this reader: a "contact support" line is
   wrong on a self-hosted install with no support channel, so pass "can this reader contact
   support" into the function that builds the message.
2. **Run the advice.** For every command or flag printed inside an error: construct the state that
   produced the error, apply the advice, repeat the original operation, and assert it now succeeds.
   Ask what the advice *does* in that state, not whether it exits 0 (`git rebase --onto` "succeeds"
   and leaves a detached HEAD; a `--branch` flag can be a no-op in the very state that recommends
   it). Then ask:
   - **When does it take effect?** A pause that lifts only on a timer or on the next request makes
     the advice look like it did nothing. Notice the fix itself where you can.
   - **Can it work at all?** A refusal backed by a stored error is the sharpest case: "repair
     storage and retry" is useless if the retry path returns the error it already holds. When the
     state lifts by itself, say so ("comes back by itself once space is freed") and make sure it
     does (see `keeping-a-failure-state-recoverable`).
   - **What can it not reach?** `.gitignore` does nothing for a file that is already tracked.
3. **Unavailable is disabled with a reason, never absent.** `if (allowed) <Control/>` is how a
   capability silently disappears. Render the control, explain why it cannot be used, and enforce
   the rule where the control mounts. For every early return in a component, list what the branch
   below it would have rendered.
4. **Native `disabled` only for a transient state with nothing to explain.** A refusal with a
   sentence is `aria-disabled="true"` plus a click guard that calls `preventDefault()` **and**
   `stopPropagation()`, with the hover styles removed. A natively disabled button shows no tooltip
   or `title` in Chromium, so "the tooltip explains it" is usually false.
5. **A recovery flag's default is for the case nobody has written yet.** When a function decides
   "offer a retry: yes or no" per refusal type, pick the default the next, unenumerated refusal
   should get, override every known type explicitly, and table-test every refusal plus success and
   loading.
6. **A waiting state keeps its primary action pressable as the restart.** Cancel is not the only
   way out of a spinner. A terminal state that a background job writes must reach the query that
   feeds the screen showing the wait.
7. **A refusal that delegates to a person tells that person.** Name who is waiting, what they must
   compare or decide, and give them the button. A request nobody is shown expires silently.

## Wording

- Lead with the outcome. A successful operation with a partial result is a success with context,
  not a failure.
- Describe what the person can do and where their work is, never how the infrastructure moves
  ("deployment", "pod", "shard" do not belong in a user-facing string).
- "Not detected", not "install X", when what failed was a lookup.
- Never name a cause the input does not support. Exit code 137 without an out-of-memory flag is
  "stopped", not "ran out of memory".
- Recognised, recoverable limits (a plan quota) show the explanation and the action (what to
  delete, where to upgrade) before any diagnostic detail.
- Keep the server the owner of the prose for classified failures, so every client says the same
  thing.

## Tests that prove it

- For each refusal: a test that builds the refusing state, follows the printed advice, and asserts
  the original operation now succeeds.
- A table test over every refusal type, plus success and loading, asserting the recovery flag.
- For a disabled-with-reason control: the reason is reachable (tooltip or inline text) and a click
  does nothing.

## Red flags

- "The banner duplicates the tooltip": check that the tooltip can appear in that state.
- "Each refusal is tested": was the pair tested in sequence?
- "Users can just run ...": did you run it against that state?
