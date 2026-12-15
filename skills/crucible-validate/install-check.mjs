#!/usr/bin/env node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseFrontmatter } from './lib/frontmatter.mjs'
import { finding, formatFindings, exitCodeFor } from './lib/report.mjs'

export const EXPECTED_AGENTS = [
  'game-researcher',
  'game-systems-designer',
  'game-economy-balance',
  'game-narrative-designer',
  'game-content-designer',
  'game-tech-architect',
  'game-art-audio-director',
  'game-ux-designer',
  'game-liveops-designer',
  'gdd-editor',
  'game-redteam',
  'game-plan-author',
]

export const EXPECTED_SKILLS = [
  'crucible',
  'crucible-baseline',
  'crucible-validate',
  'gdd-authoring',
  'game-research-method',
  'asset-spec-authoring',
  'game-impl-planning',
]

export const VALID_TOOLS = [
  'Read', 'Write', 'Edit', 'Grep', 'Glob', 'Bash', 'Skill',
  'WebSearch', 'WebFetch', 'NotebookEdit', 'TodoWrite',
]

export const VALID_MODELS = ['sonnet', 'opus', 'haiku', 'fable', 'inherit']

// Titles of games built with the pipeline. Replace the placeholder with your own.
const GAME_SPECIFIC = [/Example Game Title/i]
const SKILL_MENTION = /`([a-z][a-z0-9-]*)`\s+skill/g
const AGENT_MENTION = /`([a-z][a-z0-9-]*)`\s+agent/g

function mentions(text, pattern) {
  const out = new Set()
  pattern.lastIndex = 0
  let m
  while ((m = pattern.exec(text)) !== null) out.add(m[1])
  return out
}

export function checkInstall(root, opts = {}) {
  const expectedAgents = opts.expectedAgents ?? EXPECTED_AGENTS
  const expectedSkills = opts.expectedSkills ?? EXPECTED_SKILLS
  const findings = []
  const blocking = (file, message) => findings.push(finding({ severity: 'blocking', check: 'install', file, message }))

  const installedAgents = new Set()
  const installedSkills = new Set(expectedSkills.filter((name) =>
    fs.existsSync(path.join(root, 'skills', name, 'SKILL.md')),
  ))

  for (const name of expectedAgents) {
    const rel = `agents/${name}.md`
    const abs = path.join(root, rel)
    if (!fs.existsSync(abs)) {
      blocking(rel, `expected agent not installed: ${name}`)
      continue
    }
    installedAgents.add(name)
  }

  for (const name of expectedSkills) {
    if (!installedSkills.has(name)) blocking(`skills/${name}/SKILL.md`, `expected skill not installed: ${name}`)
  }

  const files = []
  for (const name of installedAgents) files.push({ rel: `agents/${name}.md`, kind: 'agent', expect: name })
  for (const name of installedSkills) files.push({ rel: `skills/${name}/SKILL.md`, kind: 'skill', expect: name })

  for (const { rel, kind, expect } of files) {
    const text = fs.readFileSync(path.join(root, rel), 'utf8')
    const parsed = parseFrontmatter(text)
    if (!parsed.ok) {
      blocking(rel, parsed.error)
      continue
    }

    const label = kind === 'agent' ? 'filename' : 'directory'
    if (parsed.data.name !== expect) {
      blocking(rel, `name "${parsed.data.name}" does not match ${label} "${expect}"`)
    }
    if (typeof parsed.data.description !== 'string' || parsed.data.description.trim() === '') {
      blocking(rel, 'description is empty: Claude Code selects agents and skills by description')
    }

    if (kind === 'agent') {
      const tools = String(parsed.data.tools ?? '').split(',').map((t) => t.trim()).filter(Boolean)
      if (tools.length === 0) blocking(rel, 'no tools declared')
      for (const tool of tools) {
        if (!VALID_TOOLS.includes(tool)) blocking(rel, `unknown tool: ${tool}`)
      }
      if (parsed.data.model !== undefined && !VALID_MODELS.includes(String(parsed.data.model))) {
        blocking(rel, `unknown model: ${parsed.data.model}`)
      }
    }

    for (const re of GAME_SPECIFIC) {
      const m = re.exec(text)
      if (m) blocking(rel, `game-specific reference: ${m[0]}: tool files must stay game-agnostic`)
    }

    for (const skill of mentions(parsed.body, SKILL_MENTION)) {
      if (!expectedSkills.includes(skill)) blocking(rel, `references unknown skill: ${skill}`)
    }
    for (const agent of mentions(parsed.body, AGENT_MENTION)) {
      if (!expectedAgents.includes(agent)) blocking(rel, `references unknown agent: ${agent}`)
    }
  }

  return findings
}

function main(argv) {
  const args = argv.slice(2)
  const rootIndex = args.indexOf('--root')
  const root = rootIndex === -1 ? path.join(os.homedir(), '.claude') : args[rootIndex + 1]
  const findings = checkInstall(root)
  console.log(`crucible install-check  root=${root}`)
  console.log(formatFindings(findings))
  process.exit(exitCodeFor(findings))
}

if (import.meta.filename === process.argv[1]) {
  main(process.argv)
}
