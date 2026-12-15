---
name: lessons-loop
description: Use immediately after the user corrects you, points out a mistake, or overrides an approach (any engineering-team role). Records the pattern and a self-rule to tasks/lessons.md so the same mistake doesn't recur. Invoked from eng-team-baseline's quality bar.
---

# Lessons Loop (all roles)

The team improves by never repeating a mistake. After **any** user correction, override, or
"that's wrong" moment, capture it before moving on.

## When to trigger

- The user corrects a factual/technical error you made.
- The user overrides your approach or rejects an output.
- You discover a repo convention you'd violated.
- A guardrail nearly got crossed.

## What to write

Append an entry to `tasks/lessons.md` in the active root (create it if missing). Keep each
entry short and rule-shaped:

```
## <date>: <short title>
- Context: <what I was doing>
- Mistake: <what went wrong / what the user corrected>
- Rule: <the self-instruction that prevents recurrence, imperative and specific>
- Applies to: <role(s) or "all">
```

## Rules for good lessons

- One lesson per correction; make the **Rule** line concrete and actionable, not "be careful."
- Prefer editing/strengthening an existing similar lesson over adding a near-duplicate.
- If the lesson is a durable repo fact (not just process), also suggest the user add it to the
  repo `CLAUDE.md`/memory, but you don't edit those unless asked.
- Review `tasks/lessons.md` at the start of related work so the rules actually get applied.

Recording the lesson is part of the definition of done for the turn where the correction
happened: don't skip it because the fix "already worked."
