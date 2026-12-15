---
name: product-spec
description: Use when acting as senior-pm to turn a feature idea into a written spec. Produces acceptance criteria plus the repo's feature doc, and forces an explicit agent-native-first vs bespoke decision. Pairs with superpowers:brainstorming (explore intent first) and superpowers:writing-plans (hand to architect/engineer).
---

# Product Spec (senior-pm)

Turn an idea into a crisp, testable spec the rest of the team can build from.

## Process

1. **Explore intent first** with `superpowers:brainstorming`: purpose, users, constraints,
   success criteria. Ask one question at a time; don't spec a moving target.
2. **Write `tasks/<slug>/01-spec.md`** with these sections:
   - **Problem / why now**: the user need, what prompted this, intended outcome.
   - **Users & jobs-to-be-done**: who, and what they're trying to accomplish.
   - **Scope**: in-scope bullets; an explicit **out-of-scope** list (YAGNI ruthlessly).
   - **Acceptance criteria**: numbered, testable, Given/When/Then where useful. QA will verify
     against these, so make them observable.
   - **Data & actions the AI assistant must expose**: per this repo's rule that every
     user-facing feature ships AI tools (read + action). List them so the engineer wires them.
   - **Architectural choice (agent-native-first)**: decide and record whether this is a
     workflow (scheduled trigger + node executors + template) or a bespoke service. Prefer
     agent-native unless sub-second latency is required, there's no scheduled/bulk character, or
     it can't be modeled as a DAG. State the reason. (Hand the deep design to senior-architect.)
   - **Open questions / risks**.
3. If the repo documents features under `features/NNN - <Name>.md`, note that the architect/
   engineer should create that doc as part of delivery (don't duplicate the spec there yet).

## Definition of done for a spec

- Every acceptance criterion is observable and testable.
- Out-of-scope is explicit.
- The agent-native vs bespoke decision is made with a reason.
- AI-assistant read/action tools are enumerated.

Keep it scannable. A spec that needs a meeting to interpret is not done. End with the HANDOFF
block (`next-role: senior-designer` for UI work, else `senior-architect`).
