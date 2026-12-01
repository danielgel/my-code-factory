"""Summarise a HAR (browser network export) without printing anything secret.

Run with the interpreter isolated, the HAR as an argument (it is an untrusted download):

    python3 -I <skill dir>/har_summary.py <file.har> [--host api.example.com]

--host selects the API host to analyse; without it, the host with the most fetch/XHR requests is
used. Prints, in order: totals, how it was recorded, cost per endpoint (count, preflights, bytes,
distinct bodies, cadence), the fields that changed between identical-route responses, and the
websocket frames by type. Query values are dropped and ids collapsed, because a HAR carries signed
tickets in websocket URLs and user data in paths.
"""
import collections
import hashlib
import json
import re
import statistics
import sys
from datetime import datetime

UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
OPAQUE = re.compile(r"/[A-Za-z0-9_-]{20,}(?=/|$)")


def route(url, host):
    path, _, query = re.sub(r"#.*", "", url).partition("?")
    path = re.sub(r"^\w+://[^/]+", "", path)
    path = UUID.sub("{id}", path)
    # Keep readable segments (route names) and collapse opaque ones (tokens, ids).
    path = OPAQUE.sub(lambda m: m.group(0) if re.fullmatch(r"/[a-z-]+", m.group(0)) else "/{tok}", path)
    # Parameter names only, never values (a ticket is a value): a second page or another
    # filter is its own row, so its body is never compared with the first page's.
    names = sorted({pair.split("=", 1)[0] for pair in query.split("&") if pair} - {"ticket"})
    return path + (f"?{'&'.join(names)}" if names else "")


def when(entry, t0):
    return (datetime.fromisoformat(entry["startedDateTime"].replace("Z", "+00:00")) - t0).total_seconds()


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    entries = json.load(open(args[0]))["log"]["entries"]
    if "--host" in args:
        host = args[args.index("--host") + 1]
    else:
        hosts = collections.Counter(
            re.sub(r"^\w+://([^/]+).*", r"\1", e["request"]["url"])
            for e in entries if e.get("_resourceType") in ("fetch", "xhr"))
        if not hosts:
            sys.exit("no fetch/xhr requests in this HAR; pass --host <api host>")
        host = hosts.most_common(1)[0][0]
    t0 = datetime.fromisoformat(entries[0]["startedDateTime"].replace("Z", "+00:00"))
    span = when(entries[-1], t0)
    api = [e for e in entries if host in e["request"]["url"]]
    xfer = sum(max(e["response"].get("_transferSize") or 0, 0) for e in api)
    raw = sum(max(e["response"]["content"].get("size") or 0, 0) for e in api)
    print(f"== totals: {len(entries)} entries over {span:.0f}s; {len(api)} to {host}, {xfer/1e6:.2f} MB transferred, {raw/1e6:.2f} MB raw")

    print("\n== how it was recorded (read before blaming the app for preflights or cache misses)")
    seen = collections.Counter()
    for e in entries:
        h = {x["name"].lower(): x["value"] for x in e["request"]["headers"]}
        origin = re.sub(r"^\w+://([^/]+).*", r"\1", e["request"]["url"])
        seen[(e.get("_resourceType"), origin[:30], h.get("cache-control"), e.get("_fromCache"),
              bool(e["response"].get("_fetchedViaServiceWorker")))] += 1
    for (kind, origin, cc, cached, sw), n in seen.most_common(12):
        print(f"  {n:4} {kind:10} {origin:30} cache-control={cc} fromCache={cached} viaServiceWorker={sw}")
    preflights = [e for e in api if e.get("_resourceType") == "preflight"]
    ages = {x["value"] for e in preflights for x in e["response"]["headers"] if x["name"].lower() == "access-control-max-age"}
    print(f"  preflights: {len(preflights)} for {sum(1 for e in api if e.get('_resourceType') in ('fetch', 'xhr'))} fetches; max-age {sorted(ages) or 'absent'}")
    print("  `no-cache` on every network request incl. third parties = DevTools 'Disable cache' was on;"
          " a 'disk' hit served via the service worker is Cache Storage, not the HTTP cache.")

    print("\n== cost per endpoint (fetch/xhr only; cadence = median seconds between calls)")
    by = collections.defaultdict(list)
    pre = collections.Counter(route(e["request"]["url"], host) for e in preflights)
    for e in api:
        if e.get("_resourceType") in ("fetch", "xhr"):
            by[(e["request"]["method"], route(e["request"]["url"], host))].append(e)
    rows = []
    for (method, path), es in by.items():
        size = sum(max(e["response"].get("_transferSize") or 0, 0) for e in es)
        bodies = {hashlib.sha1((e["response"]["content"].get("text") or "").encode()).hexdigest() for e in es}
        times = sorted(when(e, t0) for e in es)
        gaps = [b - a for a, b in zip(times, times[1:]) if b - a > 0.5]
        cadence = f"{statistics.median(gaps):.1f}s" if len(gaps) >= 2 else "-"
        rows.append((size, len(es), pre[path], method, path, len(bodies), cadence))
    print(f"  {'KB xfer':>9} {'calls':>5} {'pre':>4} {'bodies':>6} {'every':>6}  route")
    for size, n, p, method, path, distinct, cadence in sorted(rows, reverse=True)[:25]:
        print(f"  {size/1e3:9.0f} {n:5} {p:4} {distinct:6} {cadence:>6}  {method} {path}")
    print("  bodies=1 over many calls: every refetch returned the same bytes (an invalidation that changed nothing).")

    print("\n== fields that differ between consecutive responses of a list route")
    for (method, path), es in sorted(by.items(), key=lambda kv: -len(kv[1]))[:8]:
        docs = []
        for e in es:
            try:
                docs.append(json.loads(e["response"]["content"].get("text") or "null"))
            except ValueError:
                pass
        changed = collections.Counter()
        biggest = collections.Counter()
        for a, b in zip(docs, docs[1:]):
            if not isinstance(a, dict) or not isinstance(b, dict):
                continue
            for key in a:
                if isinstance(a[key], list) and isinstance(b.get(key), list):
                    for ra, rb in zip(a[key], b[key]):
                        if isinstance(ra, dict) and isinstance(rb, dict):
                            changed.update(f"{key}[].{k}" for k in ra if ra.get(k) != rb.get(k))
        if docs and isinstance(docs[0], dict):
            for key, value in docs[0].items():
                for row in value if isinstance(value, list) else []:
                    if isinstance(row, dict):
                        biggest.update({f"{key}[].{k}": len(json.dumps(v)) for k, v in row.items()})
        top = ", ".join(f"{k} {v/1e3:.0f}KB" for k, v in biggest.most_common(3))
        print(f"  {method} {path}: changed {dict(changed) or 'nothing'}; largest fields: {top or '-'}")

    print("\n== websocket frames (message type only; payloads dropped)")
    for e in entries:
        if e.get("_resourceType") != "websocket":
            continue
        frames = e.get("_webSocketMessages") or []
        kinds = collections.Counter()
        for m in frames:
            try:
                kinds[(m["type"], json.loads(m["data"]).get("type", "?"))] += 1
            except (ValueError, AttributeError):
                kinds[(m["type"], m["data"][:12])] += 1
        print(f"  socket at {when(e, t0):5.1f}s open {e['time']/1e3:5.1f}s: {dict(kinds)}")


if __name__ == "__main__":
    main()
