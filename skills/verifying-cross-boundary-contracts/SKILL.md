---
name: verifying-cross-boundary-contracts
description: Use when changing what one process, service or language sends that another validates or interprets, such as a handshake or capability list, a permission key or scope, an RPC action name, an enum or status string, a metadata field, CLI output another app parses, or argv another app passes to a CLI; or when each side's tests pass but the pair fails together, for example "invalid capability scope" or "unknown variant".
---

# Verifying cross-boundary contracts

## Overview

A sender and its receiver, in different processes or languages, can each pass their own suite and
still fail together, because the receiver checks an allow-list the sender's tests never see. A
typical case: a plugin starts advertising a new capability with a new scope. The host admits that
capability only with the old scope, so every handshake is refused and the plugin never attaches.
Every test is green.

**The contract is the receiver's allow-list.** A change is done when both sides agree on it and a
test proves they agree.

## Build a boundary map

Before changing a sender, write a table for the boundary you are touching. Keep it in the repo's
docs or in a project copy of this skill:

| Sender | Receiver and its allow-list | Pairing test that exists |
|---|---|---|
| e.g. the plugin's hello message | the host's handshake validator: allowed keys, allowed scopes | a shared fixture both suites read, or "none" |
| e.g. a status enum the backend writes | every client's parser, and what each does with an unknown value | "none: test both sides by value" |
| e.g. argv the desktop app builds for the CLI | that subcommand's own flag declarations (sibling commands do not share flags) | "none: read the declaration, not the help text" |
| e.g. a file a feature appends to | every reader that shows it, including ones that disagree on first-wins or last-wins | "none: read the result back through each reader" |

Find a receiver that is not in the table by searching for its refusal text (`rg "invalid scope"`),
or for the function that reads the field on the far side. An "unknown value" is normal when an
older client runs beside a newer server, so record what each receiver does with one.

## One source for shared strings

A string one language writes and another matches (an error code, a limit, a reason token, a
capability name) lives **once**, as a JSON file in a shared package. Each language either imports
it or keeps constants plus a drift test that reads the JSON and fails on any difference. Make sure
the build cache knows that both test suites depend on that file, or a change to it replays a stale
green result. Never maintain a literal on each side.

## The change, in order

1. **Name the receiver** and read its allow-list before you write the sender.
2. **Change both sides in one change.** A sender that emits what the receiver refuses ships broken.
3. **Required: a pairing test.** It feeds the receiver either the sender's real output (run the
   real sender and pass its output to the real validator) or a shared fixture that both suites
   read. A literal copied into one side's test is not a pairing test: it stays green while the
   other side drifts. Add refused variants too, so the allow-list stays exact. If the pairing test
   needs a second runtime (Node inside a Go test), make it fail when the runtime is missing, not
   skip.
4. **Prove the far side can reach it.** If the receiver or sender is a third-party tool, confirm
   the API exists in the version you pin, not only in the latest docs.

## Common mistakes

- A test stub that accepts anything. A stub stands for a real route or validator: read the real
  one and copy its refusals, or the whole path can be broken with every test green.
- A truthy check on an empty array (`if (caps.list && ...)`), which advertises a capability on
  every handshake.
- Widening the receiver to accept anything. Admit the exact new pair and keep refusing the rest.
- Relaxing a deliberate drop (messages outside an expected window) without having seen the peer
  send them. Observe first.
- Writing the opposite end of an existing mechanism (a client for an existing server, a reversed
  connection direction) from the protocol alone. Read the other end's comments line by line and
  sort each one: a protocol fact (carries over), a runtime fact (does not), or a bug already paid
  for (carries over). Keepalives and timeouts are the usual casualties.
