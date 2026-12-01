# Engineering skills

Agent skills for UI, backend and architecture work, written to be project-neutral. Each one is a
`SKILL.md` folder that Claude Code, Codex and other coding agents load when a task matches its
description: a set of rules, the tests that prove them, and the mistakes they prevent.

## Quick install

```sh
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh
```

Installs every skill into `~/.claude/skills` on any machine or VM; run it again to update. Other
targets (Codex, one repository, a Claude Code plugin, other agents) are under [Install](#install).
While the GitHub repository is private, use [From a clone](#from-a-clone-stays-up-to-date-with-git-pull)
instead: `curl` cannot fetch from a private repository, `git` can use your stored credentials.

## What's inside

| Area | Skill | Use it when |
|---|---|---|
| UI | [`writing-error-and-recovery-copy`](skills/writing-error-and-recovery-copy/SKILL.md) | Writing an error, a refusal, a disabled control, an empty or waiting state, or "try X instead" advice |
| UI | [`managing-client-async-state`](skills/managing-client-async-state/SKILL.md) | Changing a hook, store, poll, refetch, cache or socket handler; a form flickers, a row vanishes, StrictMode breaks a connection |
| UI | [`changing-shared-ui`](skills/changing-shared-ui/SKILL.md) | Changing components shared by several apps; dialogs, sheets, menus, tooltips and mobile layouts misbehave |
| UI | [`planning-ux-research`](skills/planning-ux-research/SKILL.md) | Planning a usability study, personas, journey maps, an A/B test or a findings report (templates included) |
| UI | [`checking-accessibility-wcag-22`](skills/checking-accessibility-wcag-22/SKILL.md) | Building or reviewing pages, forms, dialogs and navigation against WCAG 2.2 AA, including right-to-left and mixed-script layouts |
| UI | [`proving-ui-changes-with-screenshots`](skills/proving-ui-changes-with-screenshots/SKILL.md) | A pull request changes layout or CSS and needs Before/After screenshots at 375 px and 1440 px from synthetic fixtures |
| UI | [`budgeting-web-performance`](skills/budgeting-web-performance/SKILL.md) | Changing fonts, images, scripts, caching or page queries; LCP, INP or CLS regress |
| Backend | [`keeping-a-failure-state-recoverable`](skills/keeping-a-failure-state-recoverable/SKILL.md) | Code disables something after an I/O, disk, quota or network error and has to come back by itself |
| Backend | [`replacing-stored-objects-safely`](skills/replacing-stored-objects-safely/SKILL.md) | Replacing or sweeping objects in S3/R2/GCS behind a pointer row; `SELECT ... FOR UPDATE` plus another check; presigned uploads |
| Backend | [`analyzing-a-network-har`](skills/analyzing-a-network-har/SKILL.md) | Someone shares a HAR and asks why there are so many requests (includes a script that never prints secrets) |
| Backend | [`hardening-http-endpoints`](skills/hardening-http-endpoints/SKILL.md) | Adding or reviewing an API route, webhook, form handler or outbound fetch: secret checks, body limits, origin checks, log redaction, output escaping |
| Backend | [`releasing-backend-changes-safely`](skills/releasing-backend-changes-safely/SKILL.md) | Writing a migration, changing a deploy workflow, verifying a release or handling an incident on a small live service |
| Architecture | [`verifying-cross-boundary-contracts`](skills/verifying-cross-boundary-contracts/SKILL.md) | One process or language sends what another validates; both test suites pass but the pair fails |
| Architecture | [`sharing-state-through-its-owner`](skills/sharing-state-through-its-owner/SKILL.md) | One process wants to read or drain files another process owns; implementing a reset |
| Architecture | [`gating-features-with-flags`](skills/gating-features-with-flags/SKILL.md) | Gating or rolling out a feature per tenant, or tempted to use an env var or build flag for it |
| Architecture | [`isolating-runtime-boundaries`](skills/isolating-runtime-boundaries/SKILL.md) | One codebase runs on an edge worker and in Node, or will be forked for a sibling product; a production install crashes on import |
| Architecture | [`securing-the-build-supply-chain`](skills/securing-the-build-supply-chain/SKILL.md) | Adding or upgrading a dependency, editing GitHub Actions, or configuring a remote build cache |

## Install

### Any machine or VM (Claude Code)

```sh
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh
```

This puts every skill in `~/.claude/skills`. Start a new session and they load automatically.
Needs only `sh`, `tar` and `curl` (or `wget`). Run the same command again to update.

### Codex, or both agents

```sh
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh -s -- --target codex
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh -s -- --target all
```

### Into one repository, for everyone who works on it

```sh
cd ~/code/my-app
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh -s -- --project .
git add .claude/skills && git commit -m "Add engineering skills"
```

### As a Claude Code plugin

```sh
claude plugin marketplace add danielgel/my-code-factory
claude plugin install engineering-skills@engineering-skills
```

Or inside Claude Code: `/plugin marketplace add danielgel/my-code-factory`, then
`/plugin install engineering-skills@engineering-skills`. Add `--scope project` to both commands to
record the plugin in a repository's `.claude/settings.json`, so teammates are offered it too.
Plugin skills are namespaced, for example `engineering-skills:changing-shared-ui`.

### Other agents (Cursor, Gemini CLI, OpenCode, Copilot and more)

With the community [skills CLI](https://github.com/vercel-labs/skills):

```sh
npx skills add danielgel/my-code-factory
```

Or copy the folders into any directory your agent reads: `sh install.sh --dest <dir>`.

### From a clone (stays up to date with `git pull`)

```sh
git clone https://github.com/danielgel/my-code-factory.git
cd my-code-factory
sh install.sh --link
```

### Options

```text
sh install.sh [--target claude|codex|all] [--project DIR] [--dest DIR]
              [--link] [--force] [--uninstall] [--list] [skill ...]
```

- Name skills to install only those: `sh install.sh changing-shared-ui gating-features-with-flags`.
- A same-named skill you wrote yourself is never overwritten unless you pass `--force`.
- `--uninstall` removes only the skills this script installed.
- For a private fork, set `ENGINEERING_SKILLS_REPO=<user>/<repo>`; the script then uses `git`, so
  your stored GitHub credentials work.

## Using them

You do not call a skill directly. The agent reads each skill's `description` and loads the skill
when your task matches it. To force one, name it: "use the `replacing-stored-objects-safely`
skill" (or `/replacing-stored-objects-safely` in Claude Code).

## Contributing

- One folder per skill under `skills/`, with a `SKILL.md` whose `name` matches the folder.
- Keep skills project-neutral: no company or product names, no people's names, no internal paths
  or ticket numbers. Use a generic example instead of an incident.
- The `description` decides when a skill loads, so start it with "Use when" and list the symptoms
  someone would actually see.
- Check before opening a pull request: `claude plugin validate .` and `sh install.sh --list`.
