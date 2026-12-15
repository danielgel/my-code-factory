# CLAUDE.md

This repository is a set of project-neutral agent skills meant to be shared outside the company
and installed on any machine. `README.md` says what is in it and how it installs.

## Rules

- **Nothing private.** No company or product names, people's names, internal file paths, feature
  or ticket numbers, internal URLs, or details of a private system's security design. Skills here
  were generalised from private project skills; when porting another one, replace each incident
  with a neutral example and keep the rule and its test.
- **Layout is the contract** for three installers (`install.sh`, the Claude Code plugin in
  `.claude-plugin/`, and `npx skills`): every skill is `skills/<name>/SKILL.md`, the frontmatter
  `name` equals `<name>`, and supporting files sit beside it. Nothing else goes in `skills/`.
  Subagents are `agents/<name>.md` and slash commands are `commands/<name>.md` at the root, where
  the plugin finds them; `install.sh` copies both on a full install into a Claude Code location.
- **No em dashes** in skills or docs. Commas, parentheses, colons or separate sentences.
- `install.sh` is POSIX `sh` (it runs as `curl ... | sh` on minimal VMs): no bash-isms, no
  dependencies beyond `tar` and `curl`/`wget`, and it never replaces or removes a skill folder
  that lacks its marker file unless `--force` is given.
- New skill: add it to the table in `README.md` and to the plugin description in
  `.claude-plugin/marketplace.json`, and bump `version` in `.claude-plugin/plugin.json`.
- A skill with a `package.json` never commits `node_modules/`; its `SKILL.md` says to run `npm ci`.

## Checks

```sh
sh -n install.sh
claude plugin validate .
sh install.sh --list
sh install.sh --dest "$(mktemp -d)"     # never test against ~/.claude/skills
```

The repository is published as `danielgel/my-code-factory`. That `owner/repo` appears in `README.md`,
`install.sh` and `.claude-plugin/marketplace.json`; if it moves, replace all of them together.
