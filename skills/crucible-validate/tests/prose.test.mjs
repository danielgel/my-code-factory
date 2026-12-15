import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadShards } from '../lib/shards.mjs'
import { stripInlineCode, findProseNumerals, checkProse } from '../lib/prose.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)

test('stripInlineCode removes backtick spans', () => {
  assert.equal(stripInlineCode('regen is `data/curves.json#stamina_regen.base` per second'), 'regen is  per second')
})

test('flags a bare stat number in prose', () => {
  const found = findProseNumerals('Fireball deals 30 damage on hit.')
  assert.equal(found.length, 1)
  assert.match(found[0].match, /30 damage/)
})

test('flags seconds, percent, and gold', () => {
  assert.equal(findProseNumerals('lasts 2.5 seconds').length, 1)
  assert.equal(findProseNumerals('grants 15% crit').length, 1)
  assert.equal(findProseNumerals('costs 250 gold').length, 1)
})

test('does not flag dates, versions, or section references', () => {
  assert.deepEqual(findProseNumerals('Accessed 2026-08-17.'), [])
  assert.deepEqual(findProseNumerals('Requires Godot 4.7 and Node 22.'), [])
  assert.deepEqual(findProseNumerals('See section 4 and Stage 3 and P1 and M2.'), [])
  assert.deepEqual(findProseNumerals('Task T-0042 covers shard 02-combat.'), [])
})

test('does not flag numbers inside inline code or fenced blocks', () => {
  assert.deepEqual(findProseNumerals('regen is `4 per_second`'), [])
  assert.deepEqual(findProseNumerals('```\n30 damage\n```'), [])
})

test('does not flag table rows', () => {
  assert.deepEqual(findProseNumerals('| Fireball | 30 damage | 2 seconds |'), [])
})

test('checkProse yields warnings only', () => {
  const shards = new Map([
    ['00-x', { id: '00-x', relPath: 'design/00-x.md', body: 'deals 30 damage', bodyOffset: 9, slugs: new Set() }],
  ])
  const findings = checkProse(shards)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].severity, 'warning')
  assert.equal(findings[0].line, 10)
})

test('clean fixture produces no prose warnings', () => {
  const { shards } = loadShards(fixture('clean'))
  assert.deepEqual(checkProse(shards), [])
})
