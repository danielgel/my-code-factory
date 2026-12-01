---
name: securing-the-build-supply-chain
description: Use when adding, upgrading or approving a dependency (including a Dependabot or Renovate pull request), editing a GitHub Actions workflow, or configuring a remote build cache (Nx, Turborepo, Bazel); when a beta or release-candidate version is about to be pinned, a secret sits in job-level env, an action is pinned by tag, a fork pull request needs a token, a cached build replays a stale or secret-baked output, or a deploy or migration task is marked cacheable.
---

# Securing the build supply chain

## Overview

Every package, action and cache entry runs with the build's permissions. Three habits keep that
surface small: add fewer and more stable dependencies, give CI steps only the secrets they use,
and never let a cache replay something it cannot prove is identical.

## Dependencies

- **Prefer the platform.** `fetch`, `crypto.subtle`, `Intl`, `URL`, `structuredClone` and the
  schema library you already have usually beat a new package.
- **Check the runtime.** A package that needs Node built-ins or native code cannot enter an edge
  worker's import graph (see `isolating-runtime-boundaries`).
- **Stable releases only.** Never pin a new pre-release or bump to a release candidate
  (`2.0.0-rc.2`); wait for the stable version. For a beta pin you cannot avoid yet, make the
  update bot ignore the whole pre-release range (`>= 2.0.0-0, < 2.0.0`) so it does not propose the
  next beta, and let the leftovers check fail on `-rc` pins.
- **Tools with their own migrators** (Nx, Angular, some ORMs) are upgraded with their migrate
  command and ignored by the update bot. Ignore framework majors that peers constrain too.
- **Install scripts are an allowlist.** Keep the packages allowed to run lifecycle scripts
  (pnpm `onlyBuiltDependencies`) and any exceptions to a minimum release age short and reviewed.
- CI installs with a frozen lockfile. Run an audit of production dependencies when runtime
  dependencies change.
- Approve an update bot's pull request only after CI passes and the change is stable-only.

## GitHub Actions

| Rule | Why |
|---|---|
| `permissions: contents: read` at workflow level; widen per job only | The default token can otherwise write to the repository |
| Pin third-party actions to a full commit SHA, with the version in a comment | A tag can be moved to malicious code after review |
| `persist-credentials: false` on checkout | Later steps (and their dependencies) cannot reuse the token |
| Secrets in **step-level** `env:` only | Job-level env is visible to `pnpm install` and every package's lifecycle scripts |
| Deploy credentials in a separate workflow and protected environment, never in CI | A compromised test dependency cannot reach production |
| No admin bypass on protected environments | Branch policy is the control, so it must apply to everyone |
| Renaming a required check updates the branch ruleset in the same change | Otherwise every pull request waits forever on a check that no longer exists |

Fork and bot pull requests receive no secrets. Design every step that uses one to **fail open**
when it is empty (skip the remote cache, skip the upload), not to fail the build.

## Remote build caches

A cache hit replays outputs without running the task, so the cache key must cover everything that
changes the output, and nothing irreversible may be cached.

- **Declare baked-in environment variables as inputs**, by name, on every task that reads them
  (account IDs, public keys, feature switches). Then audit build outputs for values that must not
  ship.
- **Every file a test reads is a declared input.** If the test reads a workflow file, a hook or a
  script outside the default inputs, list it, or the cache replays an old pass.
- **Never cache side effects:** deploy, migrate, seed, sync jobs, leftover scans, dev servers and
  browser tests are `cache: false`.
- **Deploys are never "affected-only".** Release the whole commit through the deploy workflow.
- **Tokens:** read-write only on the main branch through a protected environment; read-only on
  same-repository pull requests; none on forks and bots. Local runs and agents default to no remote
  cache (`NX_NO_CLOUD=true` or equivalent).

### Before changing cache config to fix a miss or an unexpected hit

1. Is the task meant to be uncached?
2. Is caching switched off in this run (flag, env, fork)?
3. Did an input legitimately change? Ask the tool for the resolved inputs (`nx show project <name>
   --json`) instead of guessing.
4. Suspected unsafe replay: inspect the outputs and rerun with the cache skipped.

Never narrow inputs or remove an env input without proving the output is identical and free of
secrets.

## Common mistakes

- Adding a dependency for one helper the platform already provides.
- `env:` at job level "to keep it tidy", exposing a token to every install script.
- Pinning `actions/checkout@v4` and calling it pinned.
- Marking a deploy target cacheable, so a cache hit reports a release that never happened.
