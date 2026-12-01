---
name: budgeting-web-performance
description: Use when changing layouts, fonts, images, client scripts, caching, cache purges, database queries behind pages, or server or edge worker routes on a content site; when LCP, INP or CLS regress, the hero image loads late, text jumps when a web font arrives, static assets invoke server compute, a health check or search query costs too much, or a SQL LIKE filter fails only once real rows exist.
---

# Budgeting web performance

## Overview

Performance holds when each page has a budget and each change is checked against it. For a
content site most regressions come from five places: the lead image, web fonts, client
JavaScript, server work per request, and queries without limits.

## Budgets

| Metric | Target (75th percentile) | Usually broken by |
|---|---|---|
| LCP | 2.5 s or less | Lead image lazy-loaded, not prioritised, or oversized |
| INP | 200 ms or less | Heavy handlers on search, forms and galleries; long tasks |
| CLS | 0.1 or less | Images without dimensions; font swap with mismatched fallback metrics |
| Server CPU per request | Within the platform limit (for example 10 ms on a free edge tier) | Rendering work that could be static; synchronous parsing |
| API latency | p95 under 500 ms | Unbounded queries; serial outbound calls |

## Fonts

- Self-host one **variable** font file per subset; no third-party font requests and no extra
  static weights.
- `font-display: swap` with a fallback whose metrics are adjusted (`size-adjust`,
  `ascent-override`) so the swap does not shift text.

## Images

- Explicit `width` and `height` (or `aspect-ratio`) on every image.
- Store a modern format (WebP or AVIF) capped at a sensible long edge (for example 1600 px), and
  serve `srcset` and `sizes`.
- `fetchpriority="high"` on the LCP image only, and never `loading="lazy"` on it. Lazy-load
  galleries and everything below the fold.

## Client scripts

- Default browser target: Baseline Widely Available. Avoid origin trials and polyfills for
  features you do not need.
- Keep handlers short; yield in long loops; load heavy widgets (search palette, gallery) on
  interaction.
- To look up a current, Baseline-vetted pattern, Chrome's Modern Web Guidance CLI helps:
  `DISABLE_TELEMETRY=1 npx modern-web-guidance@latest search "<2-5 word capability>"`, then
  `retrieve "<guide-id>"`. Keep queries generic ("accessible form error", "optimize image
  priority") and adapt the answer to your constraints (right-to-left layout, edge runtime).

## Server and edge

- **Static assets bypass compute.** Hashed build assets are served by the asset layer or CDN and
  never invoke the worker (on Cloudflare Workers, exclude the static path from
  `run_worker_first`).
- **Health checks are shallow:** no database or storage call.
- **Purge narrowly.** On publish, invalidate only the affected paths (home, the item, its tag
  pages), not the whole cache.
- **Announcements are fail-open.** Search-engine pings, webhooks and similar side effects of a
  publish run with a short timeout (about 3 s) and never fail the publish.

## Queries

- Every list query has a limit (search, feeds, sitemaps, related items).
- **LIKE pattern limits:** some managed SQLite services cap LIKE and GLOB patterns (Cloudflare D1
  allows 50 bytes). Patterns are UTF-8 bytes, so non-Latin keywords hit the cap at half the
  characters. SQLite only evaluates a LIKE when a row reaches it, so the query passes against an
  empty table and fails in production.
- Keep keyword lists inside the cap with a unit test, and in integration tests **seed at least one
  row that reaches every filter branch**.

## Verification

- Build and run the production bundle locally, not only the dev server.
- Lighthouse or a browser test at 375 px and 1440 px for lab numbers; field data (CrUX or RUM) for
  the 75th percentile.
- Before and after numbers in the pull request for any change that targets a metric.

## Common mistakes

- Adding `loading="lazy"` to every image, including the hero.
- Fixing CLS on desktop and leaving the mobile hero without dimensions.
- A health check that runs `SELECT 1` against the database on every probe.
- Testing search against an empty table and calling the filter verified.
