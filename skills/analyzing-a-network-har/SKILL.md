---
name: analyzing-a-network-har
description: Use when someone shares a HAR, a browser DevTools network export or a request log of a web or Electron app and asks why there are so many requests, what is slow or heavy, whether calls can be reduced or consolidated, or whether a websocket could replace polling; also when a HAR shows a CORS preflight on every call or the same listing fetched every few seconds.
---

# Analyzing a network HAR

## Overview

A HAR measures one recording, not the product. First separate what the recording setup did from
what the app does, then trace each repeated request to the code or event that drives it.

## Handle it safely

- The file is an untrusted download. Keep it in its own directory, run Python with `-I`, and pass
  the path as an argument.
- Websocket URLs carry signed tickets and paths carry ids. Print routes, never full URLs; the
  script below drops query values and collapses ids. Count, size and hash payloads; do not print
  them, and never try to open encrypted payloads.

## 1. Summarise

```sh
python3 -I <this skill's directory>/har_summary.py <file.har> [--host api.example.com]
```

Without `--host` it analyses the host with the most fetch/XHR requests. It prints totals, how the
HAR was recorded, cost per endpoint (calls, preflights, bytes, distinct response bodies, cadence),
which fields changed between consecutive responses of the same route, and websocket frames by
message type.

## 2. Decide how it was recorded

| Signal | Means |
|---|---|
| `cache-control: no-cache` and `pragma: no-cache` on every request, third parties included | DevTools "Disable cache" was on. Chromium also keeps no preflight cache for those requests, so a preflight per call is the recording's doing, not the app's |
| `fromCache=disk` with `viaServiceWorker=True` | A service worker answered from Cache Storage. It proves nothing about the HTTP cache or the DevTools setting |
| A fetch cache mode in the client | Only a grep says: `grep -rnE "cache: ?['\"](no-store\|reload\|no-cache)" src/` |

Check the API's `access-control-max-age`. If it is set and preflights still repeat, ask for a
re-record with "Disable cache" unchecked before reporting preflights as a cost.

## 3. Find what drives each repeat

- **Bursts right after websocket frames** are push invalidations. `bodies=1` across a burst means
  the event announced a change that changed nothing: read the "changed" line for the field that
  actually moved, then find the server code that emits the event and whoever wrote that field.
- **Steady cadences with no frames** are timers. Find each one in the client (`setInterval`,
  refetch intervals in the data-fetching library, focus and visibility refetches) and write down
  its period beside the observed cadence.
- **Cost the HAR cannot show:** server-side work a route triggers (fan-out to other services,
  reconciliation with a worker fleet). Read the route before calling it cheap.

## Websocket proposals

If a push channel already exists, propose truthful events and narrower re-reads before proposing
row bodies on the socket. A channel scoped to a whole team or tenant cannot carry rows that only
some members may see; ids plus a re-read through the normal authorization path is usually why
events carry ids only.

## Common mistakes

- "Assets came from disk, so the DevTools cache was off": those are service-worker hits.
- "The app fetches with `no-store`": a guess until the grep finds it.
- Calling a route heavy without its `bodies` and `changed` lines.
- Blaming polling for traffic that follows websocket frames, or the reverse.
