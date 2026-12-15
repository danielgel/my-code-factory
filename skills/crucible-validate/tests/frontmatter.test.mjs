import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseFrontmatter } from '../lib/frontmatter.mjs'

test('parses scalars, inline arrays, ints, bools', () => {
  const src = [
    '---',
    'id: 02-combat',
    'title: Combat',
    'status: draft',
    'depends_on: [01-core-loop, 03-progression]',
    'data_files: []',
    'open_questions: 2',
    'locked: false',
    '---',
    '',
    '# Combat',
  ].join('\n')
  const r = parseFrontmatter(src)
  assert.equal(r.ok, true)
  assert.equal(r.data.id, '02-combat')
  assert.deepEqual(r.data.depends_on, ['01-core-loop', '03-progression'])
  assert.deepEqual(r.data.data_files, [])
  assert.equal(r.data.open_questions, 2)
  assert.equal(r.data.locked, false)
  assert.equal(r.body.trim(), '# Combat')
})

test('strips quotes from quoted scalars', () => {
  const r = parseFrontmatter('---\ntitle: "Combat: The Reckoning"\n---\nx')
  assert.equal(r.data.title, 'Combat: The Reckoning')
})

test('reports missing frontmatter', () => {
  const r = parseFrontmatter('# No frontmatter here')
  assert.equal(r.ok, false)
  assert.match(r.error, /no frontmatter/i)
})

test('reports unterminated frontmatter', () => {
  const r = parseFrontmatter('---\nid: x\nstill going')
  assert.equal(r.ok, false)
  assert.match(r.error, /unterminated/i)
})

test('body line numbers are recoverable via bodyOffset', () => {
  const r = parseFrontmatter('---\nid: x\n---\nline1\nline2')
  assert.equal(r.bodyOffset, 3)
})
