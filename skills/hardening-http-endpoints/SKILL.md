---
name: hardening-http-endpoints
description: Use when adding or reviewing an API route, webhook, form handler, admin or bearer-token endpoint, crawler or outbound fetch; when code compares a secret with ===, calls JSON.parse or request.json() on an unbounded body, stores or rate-limits by raw IP, logs headers, cookies, form fields or query strings, embeds data in JSON-LD, XML or Markdown output, or exposes drafts and internal records to anonymous readers.
---

# Hardening HTTP endpoints

## Overview

Most endpoint holes are not exotic: a secret compared with `===`, a body parsed before its size is
known, a raw IP written to a table, an error message that carries user input into the logs. Each
rule below is cheap at the edge and expensive to retrofit. Every rule has a negative test; a rule
without one quietly erodes.

## Request side

| Rule | How | Missed when |
|---|---|---|
| **Constant-time secret checks** | Hash both values to equal-length digests, then `timingSafeEqual` | `if (token === env.SECRET)`, or `timingSafeEqual` on raw buffers, which throws on unequal length and leaks it |
| **Bounded bodies** | Stream the body with a byte cap (for example 8 KB for a webhook, 24 KB for a contact form), answer `413` past it, then parse | `await request.json()` first; `Content-Length` trusted instead of counted |
| **Validate at the edge** | Parse every external payload with a schema (Zod, Valibot, JSON Schema) right after the bounded read | Types asserted with `as`; LLM or third-party JSON trusted because "it is ours" |
| **Origin on state changes** | Public `POST`/`PUT`/`DELETE` require `Origin` equal to the site's public origin and reject `Sec-Fetch-Site: cross-site` | Cookie-authenticated mutations accept any origin; behind a proxy, `new URL(request.url).origin` is the internal host, so compare with the configured public origin |
| **Rate limits on mutations** | Key limits by an HMAC of the IP (or session), keyed with a server secret | Limits keyed by raw IP, which then lands in storage and logs |

```ts
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value: string) => createHash('sha256').update(value).digest();

// Equal-length digests: no throw, no length oracle, no early exit.
export function secretMatches(presented: string | null, expected: string): boolean {
  if (!presented || !expected) return false; // an unset secret must never match an empty header
  return timingSafeEqual(digest(presented), digest(expected));
}
```

## Storage and access

- **Never persist raw IPs or visitor identifiers.** Store `HMAC-SHA256(secret, ip)`; rotating the
  key resets every bucket, which is acceptable.
- **Anonymous reads see published rows only.** Filter on status in the access rule, not in the
  page, so the REST API, search and feeds inherit it. Drafts, users, sources and job records need
  an authenticated user.
- **Fields the server computes are read-only through the API** (`approved`, `verified`,
  `checkPassed`, embeddings): `update: () => false`, set only by the job that computes them.
- **Password hash parameters are pinned once** when two runtimes create and verify the same
  hashes (a web runtime and a CLI that creates the first admin). Check the stricter runtime's
  limit: some edge WebCrypto implementations cap PBKDF2 iterations, so a CLI default above the cap
  creates logins that can never verify.

## Response and output

- `X-Content-Type-Options: nosniff` everywhere; `Cache-Control: no-store` (or `private, no-store`)
  on dynamic, mutation and health responses.
- Render user or model Markdown **without raw HTML**.
- JSON-LD inside `<script>`: escape `<` as `<` after `JSON.stringify`, or a `</script>` in
  a title ends the block. XML (sitemaps, feeds): escape `& < > " '`.
- Error responses carry a stable code and a human sentence, never a stack trace or SQL.

## Logs and telemetry

- Never log headers, cookies, tokens, form fields, raw IPs or search query strings (`?q=`).
- Label requests by **route pattern** (`/posts/:slug`), never the raw path: raw paths carry user
  input and explode metric cardinality.
- Sanitise error stacks before logging: driver errors often embed bound SQL parameters or the
  offending input in `message`.
- Telemetry is synchronous, non-throwing and fail-open: a logging failure never changes the
  response. Authentication is the opposite: it fails closed.

## Outbound fetches (crawlers, webhooks, previews)

- Explicit timeout and byte cap on every fetch.
- Block private, loopback, link-local and cloud-metadata addresses **after DNS resolution and on
  every redirect hop** (a library such as `ipaddr.js` classifies ranges). Checking only the first
  URL lets a redirect reach `169.254.169.254`.
- Crawlers honour `robots.txt` and identify themselves with a neutral user agent.

## Tests that prove it

Write these before the handler, and run them against the unfixed code first:

- Wrong token, empty token and unset secret all get `401`; a correct token of a different
  length does not throw.
- Body one byte over the cap gets `413`, and the parser is never called.
- Cross-site origin and `Sec-Fetch-Site: cross-site` get `403` on every mutation.
- Anonymous request for a draft by id, by slug and through search returns nothing.
- A write to a computed field through the API is ignored or refused.
- A redirect from a public URL to a private address is refused.
- Captured log lines for a failing request contain no IP, header, query string or form value.
- A title containing `</script><script>` renders inert in JSON-LD.

## Review checklist

- New secrets live in the environment or secret store, never in config files bundled to clients?
- Body bounded, then schema-validated, on every new route?
- Origin check and rate limit on every new mutation?
- Access rules deny anonymous reads of unpublished and internal records?
- Logs free of PII, secrets, raw paths and query strings?
- Output escaped for its context (HTML, JSON-LD, XML)?

## Common mistakes

- Returning early when the header is missing but comparing with `===` when it is present.
- Validating the body after a handler has already used one field of it.
- Putting the origin check in a middleware that a new route forgot to opt into. Prefer a wrapper
  every mutation route must pass through, and a test that lists routes and asserts they use it.
