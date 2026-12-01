---
name: checking-accessibility-wcag-22
description: Use when building or reviewing a public page, form, dialog, menu, gallery, table or navigation; when a site must meet WCAG 2.2 AA or a national standard built on WCAG (EN 301 549, Section 508, IS 5568); when the page is right-to-left (Hebrew, Arabic, Persian) or mixes scripts; when brand colours, focus rings, touch targets or mobile inputs change; or when a phone layout scrolls sideways, iOS zooms into a field, or focus disappears behind a sticky header.
---

# Checking accessibility against WCAG 2.2 AA

## Overview

Most national accessibility standards point at WCAG 2.0 or 2.1 AA. Meeting 2.2 AA covers them in
practice (2.2 removed 4.1.1 Parsing, which older standards still list, so keep markup valid).
Automated scanners such as axe find a minority of failures; the keyboard pass and the narrow
viewport pass below find most of the rest. Check at 320 px and 375 px wide and at desktop width.

## Document and language

- `<html lang>` set to the page language; `dir="rtl"` on the root for right-to-left pages.
- One `<h1>`, then headings in order. Landmarks: `<header>`, labelled `<nav aria-label>`, `<main>`,
  `<aside>`, `<footer>`.
- A skip link to `#main` (target has `tabindex="-1"`).
- Desktop and mobile navigation expose the same links in the same order (consistent navigation,
  and 3.2.6 Consistent Help for contact and help links).

## Right-to-left and mixed scripts

- **Logical CSS only:** `margin-inline`, `padding-inline`, `inset-inline-start/end`,
  `text-align: start/end`. Physical `left`/`right` breaks one of the two directions.
- Never reverse strings by hand.
- **Isolate embedded runs** of the other direction with `<bdi>` or `dir="auto"`: Latin product and
  source names, emails, URLs, dates and counters inside RTL text, and user-typed values in search
  and form fields.
- Set `dir="ltr"` on Latin-only brand marks and on numbers whose punctuation must not flip.
- Icons with direction (arrows, "next") mirror in RTL; logos and media controls do not.

## Contrast and colour

- Text at least 4.5:1 (3:1 for large text); focus indicators and UI boundaries at least 3:1
  (1.4.11).
- **Check each brand colour on each surface it can appear on.** A bright yellow accent can pass
  9:1 on a dark frame and fail under 2:1 as text on light paper. Use semantic tokens (`--accent`,
  `--ink`) that the surface redefines, so a component never tests which surface it is on, and
  re-run contrast whenever a token changes.
- Never carry meaning by colour alone.

## Targets, reflow and inputs

- Targets at least 24 by 24 CSS px (2.5.8, AA); aim for 44 by 44 on touch layouts.
- No horizontal scroll at 320 px (1.4.10): `document.documentElement.scrollWidth <=
  clientWidth + 1`. Wide tables go in a scroll container: `role="region"`, an `aria-label`,
  `tabindex="0"`, and `<th scope="col">`.
- Form inputs at least 16 px font size on phones, or iOS Safari zooms on focus.
- Content survives 1.4.12 text spacing overrides without clipping.

## Keyboard, focus and dialogs

- Everything works by keyboard in a sensible order, with a visible focus ring.
- **Focus not obscured (2.4.11):** a sticky header or cookie bar never fully hides the focused
  element; add `scroll-padding-top` for sticky headers.
- Use the native `<dialog>` with `showModal()`: it traps focus and closes on `Esc`. Restore focus
  to the trigger on close.
- Comboboxes (search palettes) use `role="combobox"` and `role="listbox"` with arrow keys, `Enter`
  and `Esc`. Carousels and galleries support arrow keys and `Home`/`End`, and announce position
  through a polite live region.
- Dragging is never the only way (2.5.7): give buttons for reorder and swipe.

## Forms and status

- A visible `<label for>` on every field; `aria-invalid` and `aria-describedby` linking the error
  and any counter; correct `autocomplete` tokens (`name`, `email`).
- Keep what the user typed after a failed submit, and do not ask for it again in the same flow
  (3.3.7 Redundant Entry).
- Announce results with `role="status"` (polite) or `role="alert"` (urgent).
- Login never requires a cognitive test such as transcribing a code without paste (3.3.8): allow
  paste and password managers.

## Motion and media

- `@media (prefers-reduced-motion: reduce)` turns off animations, transitions and smooth scroll.
- Meaningful `alt` text in the page language; decorative images `alt=""`; decorative icons
  `aria-hidden="true"`.
- Captions credit concisely and never print raw URLs; video has captions.

## Tests that prove it

- A browser test at 320 px and 375 px asserts no horizontal overflow on every template.
- A keyboard test tabs through header, search, a dialog and a form, asserting focus is visible
  and returns to the trigger after close.
- An axe (or equivalent) scan runs on each template with zero serious violations.
- A contrast test computes ratios for every token pair the design system allows.
- Locate elements like a user (`getByRole`, `getByLabel`), which also proves the accessible names
  exist.

## Common mistakes

- Testing only the desktop menu; the mobile `<details>` menu has different links.
- A focus style removed with `outline: none` and replaced by a colour change below 3:1.
- Fixing RTL with `transform: scaleX(-1)` on text containers.
- Trusting a passing axe run as proof of accessibility.
