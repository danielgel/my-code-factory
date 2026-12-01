---
name: gating-features-with-flags
description: Use when a feature needs to be gated, rolled out gradually, hidden behind a switch, or turned on per tenant, team, account or workspace; when planning a big feature and the rollout question comes up; when an enabled feature stays hidden for a signed-in user; or when tempted to gate something with a config key, an environment variable or a build flag.
---

# Gating features with flags

## Overview

Pick **one** flag mechanism and use it for every product feature: a per-tenant boolean the server
owns, changed only through an admin surface, and read by every client from the API. Not a CLI
config key, not an environment variable a person sets, not a build-time switch. Each of those is a
second mechanism with its own default, its own audit gap and its own way to drift.

**Whether to have a flag at all:** bug fixes and redesigns get none. For a big feature, ask early
in planning, as three options: no flag, default ON, default OFF. Do not infer the answer or pick a
default yourself. Record the decision in the feature's doc, and when the rollout decision changes,
delete the superseded text rather than leaving both.

## Checklist for flag `X`

Prefer a storage shape where a missing key means the default (a JSON column of flags, a key-value
table), so adding a flag needs no migration.

1. **One server-side list** of flags: `{key, label, default, description}`. The parser for stored
   flags and the validator for admin updates both read it, so a new entry needs no route change.
   Every change of a flag writes an audit record.
2. **Client mirror:** the flag's type and its default in the client's flag defaults. If the client
   cannot import the server list, a test compares them (keys and defaults) so drift fails CI.
3. **Admin surface:** the flag appears with a label and a short hint saying what it changes.
4. **Every entry to the feature reads it** (navigation, direct links and deep links, background
   pollers and providers, server routes, background jobs):
   - Clients read it through one helper (`flagOn(tenant, 'X')`) that applies the default, never a
     truthiness test on the raw object.
   - Server routes re-read the flag for the tenant and answer **404 when off**, the same as a route
     that does not exist.
   - A flag read inside SQL takes its fallback as a **parameter** from the one list. A literal
     fallback in the query (`ELSE false`) silently keeps the old default the day the list's default
     changes.
   - Long-running agents, workers or containers receive the resolved value from the server at
     start (an environment variable the server sets is fine; one a person sets is not). A dark
     feature that must fail closed treats unknown as off.
5. **Tests:** server list and client mirror agree; ON **and** OFF both verified through the real
   reader, including the chosen default with the key absent; every full-object equality assertion
   over the flags object updated (grep for them, and run them before trusting them as examples).

## Common mistakes

- Gating the navigation item and leaving the route, deep link or background poller live.
- Turning a UI visibility flag into a server or runtime prerequisite when only the UI was asked.
- Showing "disabled" when the server is too old to know the flag. "Off" and "unknown" are
  different states with different copy.
- Forgetting the public docs for a default-OFF feature. Document it with its availability stated.
- Blaming caching or deployment for "enabled but hidden" before tracing the signed-in user's
  snapshot of their tenant and the comparison that decides when it refreshes.
