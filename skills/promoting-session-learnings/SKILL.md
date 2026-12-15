---
name: promoting-session-learnings
description: Use when a session is wrapping up with learnings worth keeping, when asked to review learning proposals, triage a tasks/lessons.md backlog, or move auto-memory entries into repo instructions - any time project knowledge must be checked and filed into CLAUDE.md, AGENTS.md, a nested instruction file, a skill, a feature doc, or a worklog.
---

# Promoting Session Learnings

## Overview

A learning is promoted only when it is **verified** and lands in the **narrowest file an agent doing that work will read**. Everything else is rejected, kept where it is, or asked about. The user approves a plan before any file changes.

Sources: session drafts (yours or a notes file), `tasks/lessons.md` entries, and auto-memory files with their `MEMORY.md` lines. A backlog over ~50 entries: take up to 20 (the area the user names, else the oldest by entry date, which may not be file order) and say how many remain.

## Verify each item

Evidence is a `file:line` you read this session, output of a command you ran, or the user's words quoted from the transcript.

- A rule (from a lesson or a draft) is verified when its factual premise checks out in the current code or docs.
- A claim about what the user wants needs the user's words or action: a quote, or a lesson recording their correction. "The user prefers..." inferred by an agent is ASK.
- Durable means it will bind future work in that area, not just explain one incident.
- Check coverage by grepping the claim's key terms (command, path, identifier) across instruction files, skills, tests and docs, then reading the hits.

| Verdict | When |
|---|---|
| PROMOTE | Verified, durable, not yet in an instruction file, skill, test or feature doc |
| COVERED | Already stated there. If that text is weaker, strengthen it where it lives |
| REJECT-FALSE | Code or docs contradict it |
| REJECT-CONFLICT | Contradicts a deliberate rule. Quote the rule; never overwrite it |
| DROP | One-off incident, environment noise, or a feature request rather than knowledge |
| ASK | Unquoted user intent, or a premise you could not check |
| KEEP | Already in the right place (user-level memory; a lesson not yet durable) |

## Pick the target (narrowest first)

1. **Skill** whose procedure this is a step of.
2. **Feature doc** (`features/NNN - ...md`) when it explains how or why a shipped behavior works. Update the existing doc; a new number only for an undocumented feature.
3. **Nested instruction file** (`<dir>/CLAUDE.md` or `AGENTS.md`) when the rule applies only under that directory. If none exists, creating it is a plan item; name it like the root file that holds that kind of rule.
4. **Root CLAUDE.md / AGENTS.md** only for rules that bind the whole repo.
5. **`tasks/lessons.md`** for a correction-derived rule not yet durable.
6. **Worklog** for open findings and dated state: wherever the root instructions say known-broken items or follow-ups live, else `tasks/worklog.md` with dated entries.
7. **Auto-memory** for preferences the repo should not hold. A memory about one project goes in that project's own memory directory, never a parent or workspace one that every project loads; only cross-project preferences live there. Never for facts the repo can record.

Follow the conventions of every file you touch, source or target (headers, numbering, a derived index that must not be hand-edited).

## The plan (show this, then stop)

```
## Promotion plan
| # | Source | Claim | Verdict | Evidence | Target | Change |

## Siblings
<every other line in this checkout's tracked instruction files and skills (not other
 worktrees, scratch copies, or feature-doc history) that states the same command, path, or
 name, and whether it now disagrees; each disagreement gets its own edit, or "none found">

## Close-out
<a marker beside each item's own text (never in a derived index) so no session reviews it again:
 PROMOTE -> "Promoted -> <path>", COVERED -> "Covered by -> <path>" (+ "strengthened"),
 ASK -> no marker until answered, everything else -> "Reviewed <date>: <verdict>, <reason>";
 session notes marked processed; superseded memory file deleted + its index line removed>

## Open findings
<defects found while verifying, and the worklog entry each gets; not fixed here>
```

Then wait for approval. Time pressure does not skip the plan: the plan is the quick path, since the user approves in one reply. "Promote what's verified" or "keep it moving" still gets a plan. Apply directly only when the user's own words waive review ("no need to show me", "just apply it").

## Apply

Make exactly the approved edits, including Siblings and Close-out, then list files changed, plus any completion report the project's instructions require.

## Common Mistakes

| Mistake | Fix |
|---|---|
| Promoting to the narrow file, leaving a broader file that now contradicts it | Siblings section is required |
| Leaving a source item unmarked, so the next session re-reviews it | Close-out marks every verdict |
| Deleting a memory file or rewriting a rule unasked | It goes in the plan; the user approves |
| Root CLAUDE.md as default target | Walk the list from the top |
| A project-specific memory written to the workspace memory | Name the project first; use its memory directory |
| Reporting a found bug only in chat | Open findings -> worklog |
