---
name: game-research-method
description: Use when researching a game concept for a Crucible run (market, competitors, mechanics precedent, technology, or art and audio references). Defines source tiers, the claim ID registry format, and the rules that keep research honest.
---

# Game Research Method

Read the `crucible-baseline` skill first.

Your output is only useful if a downstream designer can tell the difference between
something you verified and something you assumed. Everything here serves that distinction.

## Source tiers

| Tier | What qualifies | How it may be used |
|---|---|---|
| 1 | Primary and verifiable: a postmortem, a patch note, a developer talk, an official sales figure, the game itself, documentation you retrieved | Any claim, including load-bearing ones |
| 2 | Secondary and reputable: an established outlet's reporting, an aggregate with a stated method, an academic paper | Any claim, flagged as secondary where it is load-bearing |
| 3 | Community and anecdotal: forum consensus, a wiki, a review aggregate, a subreddit thread | Directional signal only. Never the sole support for a design decision |
| 4 | Your own inference | Not a source. Label it as designer judgement in prose |

Prefer tier 1. A single tier 1 source beats five tier 3 sources agreeing with each other,
because community consensus reliably repeats itself without ever being checked.

## The registry

Every claim you make gets an ID and a row in `research/00-sources.md`. The table format is
parsed mechanically: keep the pipe structure exactly as shown.

    # Source Registry

    | ID | Tier | Source | Accessed |
    |---|---|---|---|
    | M-01 | 1 | Studio postmortem, GDC 2019, "Designing X" | 2026-08-17 |
    | M-02 | 3 | Community thread consensus on grind pacing | 2026-08-17 |

ID prefixes by lens, so IDs never collide between parallel researchers:

- `M-` market
- `C-` competitors
- `X-` mechanics precedent
- `E-` engineering and technology
- `A-` art and audio references

`E-` rather than `T-` on purpose: the plan's task IDs are `T-NNNN`, and a reader
skimming for `T-` should find tasks, not sources.

**Claim IDs use two or three digits.** `[M-04]`, `[C-113]`. Never four: that is the
task-ID shape (`T-0042`), and the validator distinguishes the two by digit count. A
four-digit claim ID would be read as a task reference and reported as an unregistered
claim, so the count is a hard rule rather than a style preference.

Then cite in prose: `Players abandon runs after the third failure without a meta reward
[X-07].`

## Rules

1. **Never invent a source.** No URL you did not retrieve, no title you are not certain
   exists, no figure you are reconstructing from memory. A gap in your research is a
   finding to report, not a hole to fill.
2. **Retrieve before citing.** If you cite a page, you fetched it in this task. Do not
   cite from recall, even when you are confident.
3. **Separate the claim from the inference.** "The game sold two million units [C-03]" is
   a claim. "So the genre supports a premium price" is your inference: say so.
4. **Report the absence.** If you cannot find evidence for something the design leans on,
   write it under an `## Evidence gaps` heading. This is high-value output, not failure.
5. **Date everything.** Market facts decay. The `Accessed` column is what lets a later
   reader judge staleness.
6. **Quantify where you can, and say when you cannot.** "Sessions cluster around twenty to
   forty minutes [C-05]" beats "sessions are fairly short".
7. **Contradiction is signal.** When two sources disagree, record both IDs and say which
   you weight higher and why. Do not average them into a comfortable middle.

## Structure of a research file

    # <Lens>

    ## Summary
    Five bullets a designer can act on.

    ## Findings
    One subsection per finding: the claim, the ID, the tier, and what it implies.

    ## Evidence gaps
    What you could not establish, and what it would take.

    ## Contradictions
    Where sources disagree, and your weighting.

## Per-lens focus

- **Market**: audience size and shape, price points, platform mix, release timing,
  discovery channels. Avoid forecasting; report what has happened.
- **Competitors**: five to eight closest titles. For each: what it does well, what
  players complain about, and the specific gap it leaves. The complaint list is usually
  more useful than the praise.
- **Mechanics precedent**: for each core mechanic in the brief, who has shipped something
  similar, how it was tuned, and how it failed. Failure modes are the point.
- **Technology**: engines and libraries that fit the genre and platform, with their known
  constraints. Note what is hard to author with an LLM agent, since that shapes the plan.
- **Art and audio references**: concrete, nameable references with what specifically to
  take from each. "Painterly" is not a reference; a named work plus the property you want
  is.

## Definition of done

Every claim in your file has an ID registered in the table. Your `## Evidence gaps`
section is written even if it is short. Your receipt reports `CONFIDENCE` honestly per the
`crucible-baseline` skill.
