import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { slugify, loadShards, checkShardGraph } from '../lib/shards.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)
const clean = fixture('clean')

test('slugify matches GitHub heading anchors', () => {
  assert.equal(slugify('P1 Readable at a glance'), 'p1-readable-at-a-glance')
  assert.equal(slugify('Combat: The Reckoning'), 'combat-the-reckoning')
  assert.equal(slugify('  Stamina & Focus  '), 'stamina--focus')
  assert.equal(slugify('Time-to-kill'), 'time-to-kill')
})

test('loads clean fixture shards with no findings', () => {
  const { shards, findings } = loadShards(clean)
  assert.equal(findings.length, 0)
  assert.equal(shards.size, 2)
  assert.equal(shards.get('01-core-loop').data.title, 'Core Loop')
  assert.equal(shards.get('01-core-loop').relPath, 'design/01-core-loop.md')
})

test('builds a slug set per shard', () => {
  const { shards } = loadShards(clean)
  const slugs = shards.get('00-vision-pillars').slugs
  assert.ok(slugs.has('p1-readable-at-a-glance'))
  assert.ok(slugs.has('worked-example'))
  assert.ok(slugs.has('anti-goals'))
})

test('ignores headings inside fenced code blocks', () => {
  const { shards } = loadShards(fixture('dangling-anchor'))
  const slugs = shards.get('00-vision-pillars').slugs
  assert.equal(slugs.has('not-a-heading'), false)
  assert.ok(slugs.has('worked-example'))   // real headings still indexed
})

test('returns an empty map when design/ is absent', () => {
  const { shards, findings } = loadShards(path.join(here, 'fixtures', 'does-not-exist'))
  assert.equal(shards.size, 0)
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /design\/ not found/i)
})

test('clean fixture has an acyclic shard graph', () => {
  const { shards } = loadShards(fixture('clean'))
  assert.deepEqual(checkShardGraph(shards), [])
})

test('an unknown depends_on target is blocking', () => {
  const shards = new Map([
    ['00-a', { id: '00-a', relPath: 'design/00-a.md', data: { depends_on: ['09-ghost'] } }],
  ])
  const findings = checkShardGraph(shards)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].severity, 'blocking')
  assert.equal(findings[0].check, 'graph')
  assert.match(findings[0].message, /unknown shard: 09-ghost/)
})

test('a depends_on cycle is blocking', () => {
  const shards = new Map([
    ['00-a', { id: '00-a', relPath: 'design/00-a.md', data: { depends_on: ['01-b'] } }],
    ['01-b', { id: '01-b', relPath: 'design/01-b.md', data: { depends_on: ['00-a'] } }],
  ])
  const findings = checkShardGraph(shards)
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /depends_on cycle: 00-a -> 01-b -> 00-a/)
})

test('a shard with no depends_on key does not crash the graph check', () => {
  const shards = new Map([['00-a', { id: '00-a', relPath: 'design/00-a.md', data: {} }]])
  assert.deepEqual(checkShardGraph(shards), [])
})

test('a non-array depends_on does not crash the graph check', () => {
  // C5: `depends_on: 01-core-loop` (unbracketed) parses to the bare string
  // "01-core-loop", not a one-element array. Before the guard this threw inside
  // `.map(String)`, which crashed the process at exit 1: the documented "proceed"
  // code. It must instead be tolerated here (loadShards is what reports it).
  const shards = new Map([
    ['00-a', { id: '00-a', relPath: 'design/00-a.md', data: { depends_on: '01-core-loop' } }],
  ])
  assert.deepEqual(checkShardGraph(shards), [])
})

test('a non-array depends_on is a blocking frontmatter finding, not a throw', () => {
  const { shards, findings } = loadShards(fixture('bad-list-keys'))
  assert.equal(shards.size, 2) // both shards still load: the bug is reported, not fatal
  const messages = findings.map((f) => f.message)
  assert.ok(messages.some((m) => /depends_on must be a list, got: "01-core-loop"/.test(m)))
  assert.ok(messages.some((m) => /depends_on must be a list, got: ""/.test(m)))
  assert.ok(findings.every((f) => f.severity === 'blocking' && f.check === 'frontmatter'))
  assert.doesNotThrow(() => checkShardGraph(shards))
})

test('a non-array data_files is a blocking frontmatter finding', () => {
  const { findings } = loadShards(fixture('bad-list-keys'))
  assert.ok(findings.some((f) => f.message === 'data_files must be a list, got: "mydata.json"'))
})

test('a non-array pillars is a blocking frontmatter finding', () => {
  const { findings } = loadShards(fixture('bad-list-keys'))
  assert.ok(findings.some((f) => f.message === 'pillars must be a list, got: "P1"'))
})

test('a misnamed file under design/ is a blocking layout finding, not silently dropped', () => {
  const { shards, findings } = loadShards(fixture('bad-design-filenames'))
  assert.deepEqual([...shards.keys()], ['00-vision-pillars'])
  const layoutFindings = findings.filter((f) => f.check === 'layout')
  assert.equal(layoutFindings.length, 2)
  assert.ok(layoutFindings.every((f) => f.severity === 'blocking'))
  assert.ok(layoutFindings.some((f) => f.file === 'design/2-combat.md'))
  assert.ok(layoutFindings.some((f) => f.file === 'design/02-Combat.md'))
})

test('GDD_INDEX.md and design/adr/ are excluded from the misnamed-file check', () => {
  const { findings } = loadShards(fixture('bad-design-filenames'))
  const messages = findings.map((f) => f.file)
  assert.equal(messages.includes('design/GDD_INDEX.md'), false)
  assert.equal(messages.some((f) => f.startsWith('design/adr/')), false)
})
