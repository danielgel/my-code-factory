---
id: T-0051
title: Telegraph VFX and audio cues
milestone: M3
size: M
depends_on: []
design_refs: [design/00-vision-pillars.md#p1-readable-at-a-glance, design/01-core-loop.md#worked-example]
data_contracts: []
assets: [vfx-telegraph-slash]
---

## Acceptance criteria

- Given an enemy beginning a wind-up, When the telegraph plays, Then the arc is visible for the full lead time.

## Files

create: src/vfx/telegraph.ts

## Test first

src/vfx/telegraph.test.ts, cases: lead time zero, lead time at cap, overlapping telegraphs

## Verification

npm test -- telegraph
