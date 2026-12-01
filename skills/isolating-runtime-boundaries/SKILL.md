---
name: isolating-runtime-boundaries
description: Use when one codebase runs in more than one runtime (an edge or serverless worker plus Node CLIs, cron jobs or CI scripts), or is meant to be forked for a sibling product; when a worker bundle pulls in a Node-only or native library (sharp, jsdom, fs, a database driver), a shared module imports a runtime-specific API and its unit tests need shims, a production install with dev dependencies omitted crashes on import, a CLI script runs its main when a test imports it, or product names, domains and rules are scattered across the code.
---

# Isolating runtime boundaries

## Overview

A codebase that runs on an edge worker and in Node, and that may be forked for a sibling product,
stays healthy only if three boundaries are drawn on purpose: what each runtime may import, where
product specifics live, and what a production install actually contains. Each boundary is
enforced by a test, because a single wrong import passes review and breaks a bundle.

## Boundary 1: runtimes

| Layer | May import | Must not import |
|---|---|---|
| **Worker entrypoints** (routes, request handlers) | Runtime APIs (`cloudflare:workers`, platform bindings), shared modules | Native or Node-only libraries (`sharp`, `jsdom`, `fs`, CLI modules) |
| **Node entrypoints** (CLIs, jobs, CI scripts) | Node libraries, shared modules, REST or SDK transports for the same services | Worker-only APIs |
| **Shared modules** (domain rules, config, validation, logging) | Pure TypeScript and platform-neutral web APIs (`fetch`, `crypto.subtle`, `Intl`, `URL`) | Any runtime-specific API |

- **Inject what differs.** Shared modules take dependencies and environment as arguments (a
  `Transport`, a `Storage`, an `env` object). The worker passes native bindings; the CLI passes a
  REST or S3 client behind the same interface.
- **Shared modules run in plain Node.** If a unit test needs a worker shim, the module has a
  runtime import it should not have.
- Keep heavy libraries in the directories that only Node reaches, and let a test fail when a
  worker-reachable file imports one.

## Boundary 2: product specifics

Put everything product-specific in **one config package**: identity (name, domain, mailboxes),
categories, audience lists, prompt rules, units, seed sources. Everything else stays
subject-neutral, so a sibling product is a new config package rather than a fork-and-search.

- A "leftovers" script in CI fails on: product names outside the config package, hardcoded cloud
  account or database IDs, real email addresses other than the product's own, and pre-release
  dependency pins. Run it on every change, uncached.
- Fixtures use reserved domains only (`example.com`, `example.org`, `.invalid`).

## Boundary 3: what production installs

- **Production-only import test:** install with dev dependencies omitted
  (`pnpm install --frozen-lockfile --prod`, `npm ci --omit=dev`), block network access, and import
  every runtime entrypoint. It catches a runtime package filed under `devDependencies` before the
  scheduled job does.
- In a monorepo, a workspace package imported at runtime by a production entrypoint belongs in
  `dependencies`, or the production install drops it.
- **Importable CLIs:** guard `main()` so tests can import the pure functions:

```ts
import { fileURLToPath } from 'node:url';

export function parseArgs(argv: string[]) { /* pure, unit-tested */ }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(parseArgs(process.argv.slice(2)));
}
```

## Code that crosses boundaries cleanly

- **Validate at the edge:** external JSON, LLM output and HTTP payloads are parsed with a schema
  where they enter, and typed from then on.
- **Discriminated unions over boolean combinations**, with an exhaustive `switch` whose default is
  a `never` check.
- If Node runs TypeScript directly (type stripping), enable `erasableSyntaxOnly`: no `enum`, no
  `namespace`, no constructor parameter properties, explicit `.ts` extensions on relative imports.
- Every route goes through one observability wrapper that labels it by pattern and never throws.

## Tests that prove the boundaries

- A unit test imports each shared module in plain Node with no shims.
- A test (or bundler check) fails when a worker-reachable module imports a Node-only library.
- The production-only import test runs in CI with network blocked.
- The leftovers script has its own tests: each forbidden pattern caught once, each allowed
  exception passed once.

## Review checklist

1. Does any file outside the config package hardcode product identity or rules?
2. Does any worker-reachable module import a Node-only library?
3. Do shared modules stay free of runtime-specific imports?
4. Is every runtime dependency in `dependencies`, proven by the production-only import test?
5. Are new routes wrapped, bounded and validated (see `hardening-http-endpoints`)?

## Common mistakes

- Importing one helper from a CLI module into a route, which drags the CLI's dependencies into
  the worker bundle.
- Fixing a failing shared-module test by adding a shim instead of removing the runtime import.
- A "temporary" product name in a shared module, found only when the sibling product ships with
  it.
