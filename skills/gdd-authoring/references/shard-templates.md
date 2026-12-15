# Shard Templates

One entry per numbered shard. Sections listed are in addition to the four required
rubric headings. Every shard also opens with `## Purpose`.

## 00-vision-pillars

`## Pitch` (one paragraph, no jargon) · `## Pillars` (3–5, each with an ID `P1..Pn`, a
one-line statement, and a falsifiable test for whether the game meets it) ·
`## Player fantasy` · `## Scope tier` · `## Target platforms` · `## Comparables`
(each with a claim ID) · `## Non-goals`

Pillar IDs are referenced from every other shard's frontmatter. Never renumber them.

## 01-core-loop

`## Loop diagram` (ASCII, moment-to-moment) · `## Session shape` (what a first session
looks like, then a tenth) · `## Loop tiers` (moment, encounter, run, meta) ·
`## Failure and reset` · `## Shared vocabulary` (the locked list: resources, entities,
verbs, currencies, stat names, units). Every other shard binds to this list.

## 02-combat

`## Stance and state machine` · `## Resources` · `## Action set` (one subsection per
action: cost, timing, cancel windows, counters) · `## Enemy telegraphs` ·
`## Damage and mitigation model` · `## Death and recovery` · `## Feedback layers`
(visual, audio, haptic, UI)

## 03-progression

`## Progression axes` (power, access, mastery, cosmetic: say which exist) ·
`## Unlock graph` · `## Level or tier model` · `## Respec and reversibility` ·
`## Grind guards` · `## Power ceiling`

## 04-economy

`## Currencies` (each with source, sink, cap, and conversion) · `## Faucets and sinks`
table · `## Item rarity and drops` · `## Trade or market` (or an explicit exclusion) ·
`## Inflation controls` · `## Time-to-goal budgets`

## 05-world-setting

`## Premise` · `## History and timeline` · `## Factions` (each with goal, method,
conflict) · `## Geography` · `## Tone and register` · `## Naming conventions` (so
downstream generated content stays coherent) · `## Canon rules` (what can and cannot be
retconned by later content)

## 06-narrative-quests

`## Story spine` · `## Delivery mechanisms` (cutscene, ambient, item text, systemic) ·
`## Quest archetypes` (each with structure, length, reward class) · `## Branching model`
· `## Characters` (each with want, flaw, arc) · `## Content volume` (how many of each
archetype)

## 07-content-levels

`## Space taxonomy` · `## Encounter grammar` (the vocabulary encounters are built from) ·
`## Pacing curve` · `## Difficulty model` · `## Content budget` (counts per type: this
is what the plan costs) · `## Procedural versus authored` split · `## Replay variance`

## 08-ui-ux-flows

`## Screen inventory` (every screen, with its purpose) · `## Navigation graph` ·
`## HUD layout` (what is on screen during play, and why each element earns its space) ·
`## State charts` for any multi-step flow · `## Input maps` per platform ·
`## Error and empty states` · `## Onboarding flow`

## 09-audio

`## Audio pillars` · `## Music model` (static, layered, or adaptive; with transitions) ·
`## SFX taxonomy` · `## Mix priorities` (what ducks what, and when) · `## Voice`
(or an explicit exclusion) · `## Accessibility audio` (subtitles, visualised cues)

## 10-art-direction

`## Visual pillars` · `## Style reference` (each with a claim ID) · `## Palette` ·
`## Silhouette and readability rules` · `## Camera and framing` · `## Animation
principles` · `## Asset classes` (each with technical constraints: this section feeds
the asset manifest) · `## Telegraphs` (how threat reads visually)

## 11-multiplayer-social

`## Model` (none, async, co-op, competitive) · `## Authority and topology` ·
`## Latency budget` · `## Cheat surface` · `## Social features` · `## Group sizes`

If the game is single-player, set `out_of_scope: true`, keep the rubric, and use
`## Anti-goals` to explain the exclusion.

## 12-metagame-liveops

`## Retention loops` · `## Season or event model` · `## Monetization` (each SKU with what
it sells and what it must never sell) · `## Fairness rules` · `## Telemetry events`
(named, with the decision each one informs)

If the game is premium single-player this shard is not written at all; the
`game-liveops-designer` role is not spawned, so there is no `out_of_scope` frontmatter to
set: that key exists for shards a spawned agent decided did not apply, not for a role that
never ran.

## 13-accessibility

`## Targets` (which standards, which platforms) · `## Motor` · `## Visual` ·
`## Auditory` · `## Cognitive` · `## Difficulty and assist options` ·
`## Testing method` (how each claim gets verified)

Every entry needs a testable statement, not an intention.

## 14-tech-constraints

`## Engine decision` (summary; the reasoning lives in `adr/ADR-001-engine-selection.md`) ·
`## Target hardware and budgets` (frame time, memory, download size) · `## Data schemas`
(pointing at `data/schema/`) · `## Save format and migration` · `## Netcode` (or
exclusion) · `## Build and asset pipeline` · `## Determinism requirements` ·
`## Risks`
