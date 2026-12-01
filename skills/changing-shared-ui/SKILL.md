---
name: changing-shared-ui
description: Use when changing UI components shared by more than one app or host (web and mobile web, a web app and an Electron or native shell, a component library), especially lists, overlays, dialogs, menus, sheets, popovers, toasts and mobile layouts; when a dialog fails to dim the page, a sheet opens cut off or trapped inside another dialog, a menu cannot be clicked, a tooltip never shows, a list freezes, a layout differs between hosts, or a change works in the fixture but not in the real app.
---

# Changing shared UI

## Overview

When several hosts render one set of screens, a shared component can only draw what each host
supplies. A fixture or story proves only the branch its inputs reach. A change is proven per host,
through that host's real parent route, in every state.

## Before calling it done

1. **Audit every surface of the concept on every host.** List row, header, sidebar, overflow menu,
   dashboard card, mobile layout, CLI or email wording. A rename resolved in the list and missed in
   the header is the common miss. Confirm which list people actually use: an app often has two
   components that render "the list", and a feature wired into the unused one passes every test
   and appears nowhere.
2. **Through the real host.** List every input the real host supplies that your fixture does not
   (an action, a slot, a flag, a capability) and either add it to the fixture or read the guard
   keyed on it. For each new show or hide condition, name one real state where it is true and one
   where it is false, each observed in the running app, and make a test fail on the old
   expression. A condition that can never be true in production can keep a wiring test green
   forever.
3. **Every state in the same geometry:** loading, empty, error, disabled, long content, both
   themes. Screenshot each, not only the loaded state. Put a fixture frame beside a real-app frame
   at the same window size. To produce a state in the real app, answer its requests at the browser
   boundary (for example Playwright `page.route`) with invented data. Take mobile frames in a real
   mobile emulation context (`isMobile`, touch), not by resizing a desktop window. Against an
   approved design, compare rendered height and a side-by-side frame, not only the words: matching
   copy can still render at twice the intended height.
4. **A sheet or `position: fixed` element opened from inside another dialog:** portal it to
   `document.body`, then in a real browser read the inner dialog's bounding box and its close
   button from every entry point, in the outer dialog's shortest state and in a tall window. Pass
   only if its top is inside the viewport and its width does not equal the outer dialog's. (Equal
   width is the tell that it is being laid out inside the outer panel.)
5. **Mobile:** check the breakpoint the report shows and both sides of it. 44px touch targets, a
   16px minimum font size in inputs (or iOS zooms on focus), and Enter on a mobile keyboard inserts
   a newline unless you decide otherwise.
6. **Performance**, if the change multiplies rows (children, history, new row kinds): record a
   long-task trace (`PerformanceObserver({ type: 'longtask' })`) on realistic data before and
   after.
7. **Host-only requests.** A change asked for one app still lands in shared code. Ask whether the
   other hosts get it, and gate a host-only item with a prop, a slot or a platform seam the host
   provides. Never sniff the runtime inside the shared screen.

## Layout traps

| Symptom | Cause to check first |
|---|---|
| Dialog renders under the app chrome, or the scrim does not cover the sidebar | A stacking context or a `transform` / `filter` / `backdrop-filter` ancestor. Portal window-wide overlays out of transformed or `isolation: isolate` containers. Never reach for `z-index` first |
| A sheet opened from inside another dialog is cut off at the top, or is exactly as wide as the dialog behind it | An ancestor with `transform`, `filter`, `backdrop-filter`, `contain`, or an animation whose `fill-mode` leaves a transform applied, becomes the containing block for `position: fixed` descendants. Portal to `document.body`; centre the resting dialog without a transform (auto margins), or use the browser top layer (`<dialog>.showModal()` or `popover`) |
| A floating element (tooltip, menu, toast) appears under an open modal whatever its z-index | The modal is on the top layer and the floater is not. Anything that can open over a top-layer modal must be on the top layer too, and must undo the user-agent popover styles it does not set (`inset: auto`, transparent background, `overflow: visible`) |
| Android Back or Escape leaves the page while a panel is still open | Only some overlays register a close handler. A custom panel must handle close requests the same way Escape closes it, focus return included (`CloseWatcher` where available) |
| Escape inside a small popover in a sheet closes the whole sheet | Make the inner element `popover="auto"` and let the platform close only the topmost |
| A toast appears over a modal and clicking it closes the modal | Queue toasts while a modal is open, or show feedback inline inside the modal |
| A picker is visible but inert | Modal isolation (`inert` on siblings) was applied before the portaled node mounted, so the portal was marked inert too |
| A menu in a frameless desktop title bar cannot be clicked | The window drag region swallows clicks. Every element drawn there, the scrim included, needs `-webkit-app-region: no-drag`. Verify by closing it with a click |
| A list freezes with many rows | Collapsed content still mounting its children, or an effect measuring layout of hidden elements on every commit. Do not mount hidden content; return early when nothing changed |
| A hidden terminal or canvas reports one column or zero size | It was measured while `display: none`. Keep it mounted with layout suspended, and fit only when visible |
| A tooltip never shows | Its trigger is natively `disabled`, or wrapped in a `display: contents` element with no hit box |
| "It scrolls" but does not | Print `scrollWidth`, `clientWidth` and `scrollLeft` of the element you believe scrolls |
| An indented control runs past its card by exactly its indent | `margin-left` plus `max-width: 100%`: the cap ignores the margin. Use `max-width: calc(100% - <margin>)` |
| Two utility classes fight | Make it one class. Do not reason about which one wins |
| A CSS class reused for a new screen looks wrong | A class carries rules, not the markup it presumes. Extract a component |
| A pseudo-element tap area measures 2px short | `inset` counts from the padding box, inside the border. A 32px control with a 1px border needs `inset: -7px` to reach 44px |

## Rules

- Preserve established navigation and actions when simplifying. A removed shortcut keeps its
  overflow-menu entry.
- A borrowed manual control is added beside the automatic path, never in place of it.
- When given a visual reference, copy its decisions (radius step, weight, hierarchy), not its
  incidental values, and map its steps onto existing components.
- Copy a visual between surfaces with its placement (gutter, height, container padding). Measure.
- An automatic open (select the newest item) is gated on the list staying visible beside the opened
  item. On a phone, where the list is hidden while an item is open, it should open nothing.
- A navigation action follows where the pane is placed. "Back to list" next to a visible list is
  nonsense; render it only when the host passes a back handler and the list is not beside the pane.
- Context that actions need outside the list (sheets, dashboards) comes from a provider at the app
  shell. Elements rendered outside a nested provider silently get the default value.
