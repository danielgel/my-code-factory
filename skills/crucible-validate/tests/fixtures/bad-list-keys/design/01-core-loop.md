---
id: 01-core-loop
title: Core Loop
status: reviewed
owner: game-systems-designer
depends_on:
data_files: mydata.json
pillars: P1
open_questions: 0
version: 1
---

# Core Loop

This shard has an empty `depends_on:` value (parses to `""`, not `[]`), plus
unbracketed `data_files` and `pillars` values: the same authoring mistake on
every list-valued key.

## Worked example

Enter room, clear it, bank at the shrine, spend on one upgrade.

## Anti-goals

Open-world free roam: rejected as unbudgetable at indie tier.

## Tuning knobs

- `room_count`: longer runs.

## Open questions

None.
