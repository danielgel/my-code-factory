---
name: ux-design-review
description: Use when acting as senior-designer to design or review UI/UX. Covers Tailwind + dark-mode CSS-variable conventions, reuse of existing ui/ primitives, live visual verification via chrome-devtools MCP, and the dashboard live-vs-demo data rule. Pairs with dataviz (charts) and web-perf (load quality).
---

# UX / Design Review (senior-designer)

Design flows and components that fit the existing system, then verify them visually.

## Principles

- **Reuse before create.** Check `components/ui/` primitives (Button, Input, etc.) and existing
  page patterns before proposing anything new. Match spacing, typography, and interaction idioms
  already in the app.
- **Dark mode is first-class.** Style via the app's CSS-variable / Tailwind dark-mode approach,
  never hardcode colors that break in one theme. Verify both themes.
- **Accessibility.** Keyboard reachable, visible focus, labelled controls, sufficient contrast.
- **Loading & empty states.** For data views, design real loading/empty/error states. For
  dashboards, respect the live-vs-demo rule: during load show empty typed shells, not demo data
  (avoids a flash of mock content).
- **Charts / data viz** → use the `dataviz` skill for palette, chart-type, and legend/axis rules.

## Deliverable: `tasks/<slug>/02-design.md`

- User flow (steps / states) and where it lives in the route map.
- Component breakdown: which existing primitives to reuse, what (if anything) is genuinely new.
- Layout notes (ASCII wireframe is fine), responsive behavior, both light/dark treatments.
- Interaction & edge states (loading, empty, error, disabled).
- Accessibility notes.

## Visual verification (chrome-devtools MCP)

When a build is runnable, verify against the design rather than assuming:
- Take snapshots/screenshots of the affected screens in both themes.
- Check layout at a small and large viewport.
- Flag perf-affecting choices (huge images, layout shift): hand to `web-perf` if deeper.

End with the HANDOFF block (`next-role: senior-architect`).
