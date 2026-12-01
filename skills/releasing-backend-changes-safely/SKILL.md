---
name: releasing-backend-changes-safely
description: Use when writing a database migration, changing a deploy workflow, adding an endpoint, scheduled job or outbound call to a live service, after a deploy, or during a production incident; when a rollback would run old code against a new schema, a column is renamed or dropped, a generated migration drops a table nobody meant to drop, a health check queries the database, error-budget percentages swing wildly on low traffic, or nobody can say which version is live.
---

# Releasing backend changes safely

## Overview

A release is safe when the previous version can still run against whatever the new one left
behind, and when someone can tell within minutes whether the new one works. The habits below keep
both true for a small service with one owner and little traffic, where a percentage-based error
budget says nothing and a bad deploy is noticed by readers first.

## Principles

1. **Roll back first, debug second.** On a post-deploy `5xx` regression, restore the previous
   version (or switch the failing job off with its kill switch) before looking for the cause.
2. **Fail-open telemetry, fail-closed auth.** Logging and metrics never throw or change a response;
   authentication and signature checks never default to allow.
3. **Low-traffic rule.** Below roughly 1,000 events in a 28-day window, a percentage SLO is noise.
   Read every individual server error, failed delivery and failed job run instead of freezing
   deploys on a ratio.
4. **Free-tier and quota limits are reliability limits.** Alert at 80% of each one (requests per
   day, CPU per request, database reads and writes, log volume, per-run spend on paid APIs).

## Migrations: expand, then contract

Migrations run before the new code deploys, so **the old code must keep working on the new
schema**. That is what makes a rollback safe.

| Change | Release 1 (expand) | Release 2+ (contract) |
|---|---|---|
| Add a column | Add it nullable or with a default; old code ignores it | Make it required once every writer sets it |
| Rename a column | Add the new one, write both, backfill, read the new one | Drop the old one after no deployed version reads it |
| Remove a feature | Remove the code, keep the tables and rows | Drop tables only in a separate, deliberate release |

- Never drop or rename a column in the same release as the code that stops using it.
- **Schema generators diff the code against the database.** Removing a model while keeping its
  table makes the next generated migration emit `DROP TABLE`. Add a snapshot-only migration (one
  that updates the generator's snapshot and runs no SQL) and review every generated migration by
  hand. Turn off automatic schema push in production.
- Take a point-in-time restore bookmark before migrating, and only restore to it after checking
  the old code is compatible with that schema.

## The deploy pipeline

- Deploy the tip of the main branch only after CI passed on that exact commit.
- **Pre-flight before anything irreversible:** check every required secret and variable is present
  and non-empty, and stop before touching the database if one is missing. An empty string that is
  "optional" in the code may be required by the release.
- Use separate, minimal tokens for migrating and for deploying, in a protected environment.
- Tag the release with the commit SHA and expose it on the health endpoint.
- On failure, print the exact rollback command in the run summary. Do not roll back
  automatically: a rollback across a schema change needs a human to confirm compatibility.
- A pipeline that can be paused (a "disable workflow" switch) beats one that needs a code change
  to stop.

## Post-deploy checklist

1. `GET /health` returns `200`, `status: "ok"`, the expected release SHA and a request id header.
   Automate this check in the pipeline.
2. Spot-check the home page, search, the admin login shell, apex to `www` (or reverse) redirect,
   HTTPS redirect, `robots.txt` and the sitemap as served (edge or CDN features can rewrite them).
3. Watch error logs and per-route outcomes for 30 minutes.
4. Check the next run of every scheduled job: items processed, spend, errors.

## New routes and jobs

- **Health checks are shallow**: no database or storage call. A health endpoint that queries the
  database turns a database blip into a fleet-wide restart and costs a read per probe.
- Every outbound call has an explicit timeout, a bounded response read and an idempotency key.
  Jobs that must not overlap take a lease (a lock row with an expiry) rather than trusting the
  scheduler.
- Routes are labelled by pattern in logs and metrics, never by raw URL.
- Every new failure mode gets a test that reproduces it before the fix ships.

## Incidents

1. Acknowledge and classify severity (SEV1: site down or data at risk; SEV2: a core flow broken;
   SEV3: degraded).
2. Stabilise: roll back, disable the job, or restore data (after checking schema compatibility).
3. Diagnose from logs with read-only credentials.
4. Fix forward with a test covering the failure.
5. For SEV1 and SEV2, write a blameless postmortem (`docs/postmortems/YYYY-MM-DD-<slug>.md`):
   summary, impact, timeline, root causes, detection, actions.

## Common mistakes

- Treating "the migration ran" as "the release is safe" without asking what the previous version
  does with the new schema.
- Auto-rolling back code while the schema stays migrated forward.
- A deploy that silently succeeds with a missing variable, discovered when a feature quietly turns
  off in production.
- Checking only the status code of the health endpoint, so an old version answering `200` passes.
