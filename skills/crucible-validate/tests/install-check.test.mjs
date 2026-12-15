import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { checkInstall, EXPECTED_AGENTS, EXPECTED_SKILLS } from '../install-check.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)
const small = { expectedAgents: ['game-researcher'], expectedSkills: ['crucible-baseline'] }

test('the expected rosters match the spec counts', () => {
  assert.equal(EXPECTED_AGENTS.length, 12)
  assert.equal(EXPECTED_SKILLS.length, 7)
  assert.ok(EXPECTED_AGENTS.includes('gdd-editor'))
  assert.ok(EXPECTED_SKILLS.includes('crucible'))
})

test('good fixture passes', () => {
  assert.deepEqual(checkInstall(fixture('install-good'), small), [])
})

test('reports a name that does not match the filename', () => {
  const messages = checkInstall(fixture('install-bad'), small).map((f) => f.message).join('\n')
  assert.match(messages, /name "game-reasearcher" does not match filename "game-researcher"/)
})

test('reports empty description, unknown tool, unknown model', () => {
  const messages = checkInstall(fixture('install-bad'), small).map((f) => f.message).join('\n')
  assert.match(messages, /description is empty/)
  assert.match(messages, /unknown tool: Telepathy/)
  assert.match(messages, /unknown model: gpt-9/)
})

test('reports references to agents and skills that do not exist', () => {
  const messages = checkInstall(fixture('install-bad'), small).map((f) => f.message).join('\n')
  assert.match(messages, /references unknown skill: nonexistent-skill/)
  assert.match(messages, /references unknown agent: game-ghostwriter/)
})

test('reports game-specific content in a tool file', () => {
  const messages = checkInstall(fixture('install-bad'), small).map((f) => f.message).join('\n')
  assert.match(messages, /game-specific reference: Example Game Title/)
})

test('reports a skill whose name does not match its directory', () => {
  const messages = checkInstall(fixture('install-bad'), small).map((f) => f.message).join('\n')
  assert.match(messages, /name "wrong-name" does not match directory "crucible-baseline"/)
})

test('reports a missing expected agent', () => {
  const findings = checkInstall(fixture('install-good'), {
    expectedAgents: ['game-researcher', 'game-redteam'],
    expectedSkills: ['crucible-baseline'],
  })
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /expected agent not installed: game-redteam/)
})

test('reports a missing expected skill', () => {
  const findings = checkInstall(fixture('install-good'), {
    expectedAgents: ['game-researcher'],
    expectedSkills: ['crucible-baseline', 'crucible'],
  })
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /expected skill not installed: crucible/)
})
