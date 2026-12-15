# Engineering skills

Agent skills for UI, backend and architecture work, written to be project-neutral. Each one is a
`SKILL.md` folder that Claude Code, Codex and other coding agents load when a task matches its
description: a set of rules, the tests that prove them, and the mistakes they prevent.

Two multi-agent pipelines for Claude Code ship with them: an engineering team (`/team`) and a
game design pipeline (`/crucible`). Each is a set of skills plus the subagents in `agents/`; see
[Pipelines](#pipelines).

## Quick install

```sh
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh
```

Installs every skill into `~/.claude/skills`, and the pipeline agents and the `/team` command
into `~/.claude/agents` and `~/.claude/commands`, on any machine or VM; run it again to update. Other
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
| Process | [`promoting-session-learnings`](skills/promoting-session-learnings/SKILL.md) | A session ends with learnings worth keeping, or a lessons backlog or memory entries need filing into repo instructions |
| Team pipeline | [`eng-team-baseline`](skills/eng-team-baseline/SKILL.md) | Starting any engineering-team role task: the handoff protocol, artifact layout, escalation rules and definition of done |
| Team pipeline | [`eng-team-guardrails`](skills/eng-team-guardrails/SKILL.md) | Alongside the baseline: no direct database access, no commits or pushes, stay inside the active worktree, no secrets |
| Team pipeline | [`product-spec`](skills/product-spec/SKILL.md) | Acting as product manager: turning a feature idea into a spec with testable acceptance criteria |
| Team pipeline | [`ux-design-review`](skills/ux-design-review/SKILL.md) | Acting as designer: designing or reviewing UI with dark mode, existing primitives and live visual checks |
| Team pipeline | [`architecture-decision`](skills/architecture-decision/SKILL.md) | Acting as architect: choosing an approach, recording it as an ADR and writing the implementation plan |
| Team pipeline | [`qa-verification`](skills/qa-verification/SKILL.md) | Acting as QA: verifying a feature against its spec with a verification matrix and a go/no-go report |
| Team pipeline | [`writing-sql-for-review`](skills/writing-sql-for-review/SKILL.md) | A task needs a database read, write or schema change and the agent must hand the SQL to a person instead of running it |
| Team pipeline | [`lessons-loop`](skills/lessons-loop/SKILL.md) | Right after a correction: record the pattern and a self-rule in `tasks/lessons.md` |
| Game design | [`crucible`](skills/crucible/SKILL.md) | Running the pipeline that turns a game idea into a sharded design document and an implementation plan |
| Game design | [`crucible-baseline`](skills/crucible-baseline/SKILL.md) | Starting any pipeline agent task: file layout, frontmatter contract, receipt format and citation rules |
| Game design | [`crucible-validate`](skills/crucible-validate/SKILL.md) | Mechanically validating a game directory before a checkpoint, or regenerating the traceability report (Node scripts with tests) |
| Game design | [`game-research-method`](skills/game-research-method/SKILL.md) | Researching a game concept: source tiers, the claim ID registry and the rules that keep research honest |
| Game design | [`gdd-authoring`](skills/gdd-authoring/SKILL.md) | Writing or revising a design shard: the eight-point detail rubric and per-shard templates |
| Game design | [`asset-spec-authoring`](skills/asset-spec-authoring/SKILL.md) | Specifying game assets for generation: manifest schema, prompt template and acceptance criteria |
| Game design | [`game-impl-planning`](skills/game-impl-planning/SKILL.md) | Turning a finished design document into milestones, task files and an execution guide |

## Pipelines

Both pipelines run in Claude Code and need their subagents, so install them with `install.sh`
(a full install places `agents/` and `commands/` beside the skills).

| Pipeline | Start it with | Agents (in [`agents/`](agents)) |
|---|---|---|
| Engineering team | `/team <feature>` ([`commands/team.md`](commands/team.md)) | `senior-pm`, `senior-designer`, `senior-architect`, `senior-engineer`, `devops-engineer`, `qa-engineer` |
| Game design | `/crucible` (the [`crucible`](skills/crucible/SKILL.md) skill) | `game-researcher`, `game-systems-designer`, `game-tech-architect`, `game-economy-balance`, `game-narrative-designer`, `game-content-designer`, `game-art-audio-director`, `game-ux-designer`, `game-liveops-designer`, `gdd-editor`, `game-redteam`, `game-plan-author` |

- The engineering team relays work between roles through files under `tasks/<slug>/`. Its agents
  never touch a database or commit: they hand SQL and commit messages back to you. The role
  skills assume a pnpm monorepo; the repository's own `CLAUDE.md` always wins.
- The game design pipeline calls its validator at `~/.claude/skills/crucible-validate`. Run
  `npm ci` in that folder once after installing (it has one dependency).

## Install

### Any machine or VM (Claude Code)

```sh
curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh
```

This puts every skill in `~/.claude/skills`, the agents in `~/.claude/agents` and the `/team`
command in `~/.claude/commands`. Start a new session and they load automatically.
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
              [--link] [--skills-only] [--force] [--uninstall] [--list] [skill ...]
```

- Name skills to install only those: `sh install.sh changing-shared-ui gating-features-with-flags`.
- A same-named skill you wrote yourself is never overwritten unless you pass `--force`.
- Agents and commands are installed only by a full install (no skill named) into a Claude Code
  location (`--target claude` or `--project`). `--skills-only` leaves them out.
- A same-named agent or command of your own is never overwritten either, unless you pass `--force`.
- `--uninstall` removes only what this script installed.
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
