---
name: proving-ui-changes-with-screenshots
description: Use when a pull request changes layout, CSS, components, pages or a design prototype and reviewers need to see it; when a UI change needs Before/After evidence at mobile and desktop widths, screenshots need realistic content without seeding fake data into a real database, images in a pull request body do not render, or a change "works" by HTTP status or a passing build but the page was never opened.
---

# Proving UI changes with screenshots

## Overview

A reviewer cannot approve a layout from a diff of CSS. Every UI pull request carries Before and
After screenshots at a phone width and a desktop width, taken from synthetic fixtures, inspected
by the author, and embedded so they render in the pull request.

## Rules

- **Synthetic fixtures only.** Never seed fake records into a local or production database to fill
  a layout, and never screenshot production data, admin tables or anyone's personal data. Serve
  fixtures through browser request interception (Playwright `page.route()`) or a static HTML
  prototype, and mark them visibly as test data.
- **Two widths, full page:** 375 by 900 and 1440 by 1000.
- **Every state, not only the happy one:** populated, empty, long text, missing image, error and
  404. Expectations for those states:
  - Empty listings explain themselves, keep navigation, and link home; an empty listing page is
    `noindex, follow` so search engines skip it.
  - A missing image shows a neutral fallback, never stock art that claims to depict the subject.
  - Error and 404 pages render inside the site shell, with a retry or home link and no stack trace.
- **Look at every PNG yourself** before attaching it: alignment, clipping, overflow, contrast,
  fonts loaded, right-to-left direction where relevant.
- **Keep PNGs small:** under about 300 KB each, under `docs/design/screenshots/<feature>/`.
- **One session drives the browser.** Start the dev server and run browser tests from a single
  session; parallel agents each starting a dev server fight over ports and leave orphans.

## Capture

From a running dev server, through the browser test suite with a screenshot directory set, or
from a static prototype:

```sh
npx playwright screenshot --viewport-size=375,900 --full-page \
  docs/design/prototypes/<feature>.html docs/design/screenshots/<feature>/after-375.png
npx playwright screenshot --viewport-size=1440,1000 --full-page \
  docs/design/prototypes/<feature>.html docs/design/screenshots/<feature>/after-1440.png
```

Take the `before-*` pair on the base branch before editing, and the `after-*` pair on the branch.

## Embed in the pull request

Relative image paths do not render in pull request bodies. Commit the PNGs, push, and link them by
commit SHA:

```markdown
## Visuals

| View | Before | After |
| --- | --- | --- |
| Mobile (375px) | ![before-375](https://github.com/<owner>/<repo>/blob/<sha>/docs/design/screenshots/<feature>/before-375.png?raw=true) | ![after-375](https://github.com/<owner>/<repo>/blob/<sha>/docs/design/screenshots/<feature>/after-375.png?raw=true) |
| Desktop (1440px) | ![before-1440](https://github.com/<owner>/<repo>/blob/<sha>/docs/design/screenshots/<feature>/before-1440.png?raw=true) | ![after-1440](https://github.com/<owner>/<repo>/blob/<sha>/docs/design/screenshots/<feature>/after-1440.png?raw=true) |
```

Above the table, say **what changed and why** in a sentence or two. Update the SHA
(`gh pr edit <n> --body-file -`) whenever later commits change the screenshots. For a pull request
with no UI change, write `No UI change.` under `## Visuals`.

## Hydration is not a status code

A `200` from the server or a passing production build does not prove the client hydrated. After
changing the bundler config, the framework, React or a UI dependency, open the page (and the admin
panel, if there is one) in a real browser, interact with a form and a menu, and check the console
for errors.

## Common mistakes

- Screenshots of the populated state only, so the empty and error states ship unseen.
- A desktop screenshot at the default 1280 px viewport, missing the layout at 1440 px.
- Placeholder data that looks real enough to be mistaken for published content.
- Embedding by branch name, so the images change under reviewers as the branch moves.
