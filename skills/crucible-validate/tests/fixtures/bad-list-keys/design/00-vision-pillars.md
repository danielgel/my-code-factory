---
id: 00-vision-pillars
title: Vision and Pillars
status: reviewed
owner: game-systems-designer
depends_on: 01-core-loop
data_files: []
pillars: [P1]
open_questions: 0
version: 1
---

# Vision and Pillars

An LLM wrote `depends_on: 01-core-loop` without brackets, which the frontmatter
parser reads as the bare string `"01-core-loop"`, not a one-element list.

## Worked example

Player enters a room, sees one telegraphing enemy, and dodges.

## Anti-goals

Simultaneous multi-enemy telegraphs: rejected as unreadable.

## Tuning knobs

- `telegraph_lead`: longer is more readable.

## Open questions

None.
