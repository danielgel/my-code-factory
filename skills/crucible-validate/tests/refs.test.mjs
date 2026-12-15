import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadShards } from '../lib/shards.mjs'
import { extractDocRefs, extractDataRefs, loadDataIndex, getPath, checkRefs } from '../lib/refs.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)

test('getPath walks dotted paths and returns undefined for misses', () => {
  const obj = { a: { b: { c: 7 } }, list: [1, 2] }
  assert.equal(getPath(obj, 'a.b.c'), 7)
  assert.equal(getPath(obj, 'a.b.missing'), undefined)
  assert.equal(getPath(obj, 'list.1'), 2)
  assert.equal(getPath(obj, 'a.b.c.d'), undefined)
})

test('extractDocRefs finds design refs with line numbers', () => {
  const body = ['intro', 'see `design/02-combat.md#stamina` here', ''].join('\n')
  const refs = extractDocRefs(body)
  assert.equal(refs.length, 1)
  assert.equal(refs[0].file, 'design/02-combat.md')
  assert.equal(refs[0].anchor, 'stamina')
  assert.equal(refs[0].line, 2)
})

test('extractDataRefs finds data refs with json paths', () => {
  const refs = extractDataRefs('regen is `data/curves.json#stamina_regen.base`')
  assert.equal(refs.length, 1)
  assert.equal(refs[0].file, 'data/curves.json')
  assert.equal(refs[0].jsonPath, 'stamina_regen.base')
})

test('refs inside fenced blocks are ignored', () => {
  const body = ['```', 'design/02-combat.md#anything', '```'].join('\n')
  assert.deepEqual(extractDocRefs(body), [])
  assert.deepEqual(extractDataRefs('```\ndata/x.json#a.b\n```'), [])
})

test('loadDataIndex keys by relative path', () => {
  const { index, findings } = loadDataIndex(fixture('clean'))
  assert.equal(findings.length, 0)
  assert.equal(getPath(index.get('data/curves.json'), 'stamina_regen.base'), 4)
})

test('clean fixture has no ref findings', () => {
  const { shards } = loadShards(fixture('clean'))
  const { index } = loadDataIndex(fixture('clean'))
  assert.deepEqual(checkRefs(shards, index), [])
})

test('dangling doc anchor and data path are both blocking, fenced example is not', () => {
  const { shards } = loadShards(fixture('dangling-anchor'))
  const { index } = loadDataIndex(fixture('clean'))
  const findings = checkRefs(shards, index)
  assert.equal(findings.length, 2)
  assert.ok(findings.every((f) => f.severity === 'blocking'))
  assert.ok(findings.some((f) => /ghost-heading/.test(f.message)))
  assert.ok(findings.some((f) => /ghost\.path/.test(f.message)))
  assert.equal(findings.some((f) => /example/.test(f.message)), false)
})

test('a ref to a shard file that does not exist is blocking', () => {
  const shards = new Map([
    ['00-x', { id: '00-x', relPath: 'design/00-x.md', body: 'see `design/99-nope.md#h`', bodyOffset: 9, slugs: new Set() }],
  ])
  const findings = checkRefs(shards, new Map())
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /99-nope\.md/)
})
