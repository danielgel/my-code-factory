import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadShards } from '../lib/shards.mjs'
import { loadDataIndex } from '../lib/refs.mjs'
import { loadManifest } from '../lib/assets.mjs'
import { loadTasks, checkPlan, MAX_SHARD_REFS } from '../lib/plan.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)

function context(name) {
  const { shards } = loadShards(fixture(name))
  const { index } = loadDataIndex(fixture(name))
  const { entries } = loadManifest(fixture(name))
  const { tasks } = loadTasks(fixture(name))
  return { gameDir: fixture(name), tasks, shards, index, entries }
}

test('loadTasks reads task frontmatter keyed by id', () => {
  const { tasks, findings } = loadTasks(fixture('clean'))
  assert.equal(findings.length, 0)
  assert.equal(tasks.size, 1)
  assert.equal(tasks.get('T-0051').data.milestone, 'M3')
  assert.equal(tasks.get('T-0051').relPath, 'plan/tasks/T-0051-telegraph-vfx.md')
})

test('missing plan dir yields an empty map and one blocking finding', () => {
  const { tasks, findings } = loadTasks(fixture('no-rubric'))
  assert.equal(tasks.size, 0)
  assert.match(findings[0].message, /plan\/tasks\/ not found/)
})

test('clean fixture passes every plan-phase check', () => {
  const ctx = context('clean')
  assert.deepEqual(checkPlan(ctx.gameDir, ctx), [])
})

test('bad-plan reports the task cycle and the unknown dependency', () => {
  const ctx = context('bad-plan')
  const messages = checkPlan(ctx.gameDir, ctx).map((f) => f.message).join('\n')
  assert.match(messages, /dependency cycle: T-0001 -> T-0002 -> T-0001/)
  assert.match(messages, /unknown dependency: T-8888/)
})

test('bad-plan reports invalid size, no design_refs, and a dangling anchor', () => {
  const ctx = context('bad-plan')
  const messages = checkPlan(ctx.gameDir, ctx).map((f) => f.message).join('\n')
  assert.match(messages, /invalid size "XL"/)
  assert.match(messages, /cites no design_refs/)
  assert.match(messages, /dangling design_ref anchor: design\/00-vision-pillars\.md#ghost-anchor/)
})

test('bad-plan reports the uncovered shard', () => {
  const ctx = context('bad-plan')
  const messages = checkPlan(ctx.gameDir, ctx).map((f) => f.message).join('\n')
  assert.match(messages, /01-core-loop.*cited by no task/)
})

test('out_of_scope shards are exempt from coverage', () => {
  const ctx = context('bad-plan')
  ctx.shards.get('01-core-loop').data.out_of_scope = true
  const messages = checkPlan(ctx.gameDir, ctx).map((f) => f.message).join('\n')
  assert.equal(/01-core-loop.*cited by no task/.test(messages), false)
})

test('citing more than MAX_SHARD_REFS shards is a warning, not blocking', () => {
  const shards = new Map(
    ['00-a', '01-b', '02-c', '03-d'].map((id) => [
      id,
      { id, relPath: `design/${id}.md`, data: {}, slugs: new Set(['h']), body: '' },
    ]),
  )
  const tasks = new Map([
    [
      'T-0001',
      {
        id: 'T-0001',
        relPath: 'plan/tasks/T-0001-wide.md',
        body: '',
        data: {
          id: 'T-0001', title: 'Wide', milestone: 'M0', size: 'L', depends_on: [],
          design_refs: ['design/00-a.md#h', 'design/01-b.md#h', 'design/02-c.md#h', 'design/03-d.md#h'],
          data_contracts: [], assets: [],
        },
      },
    ],
  ])
  const findings = checkPlan(fixture('clean'), { tasks, shards, index: new Map(), entries: [] })
  const wide = findings.filter((f) => /cites 4 shards/.test(f.message))
  assert.equal(wide.length, 1)
  assert.equal(wide[0].severity, 'warning')
  assert.equal(MAX_SHARD_REFS, 3)
})

test('a dangling design_ref anchor yields both a dangling-anchor finding and an uncovered-shard finding', () => {
  // lib/plan.mjs:82: the dangling-anchor branch `continue`s before `citedShards.add`,
  // so a task whose only ref to a shard is a dangling anchor genuinely does not count
  // as covering it. This was previously read-verified but untested.
  const shards = new Map([
    ['00-a', { id: '00-a', relPath: 'design/00-a.md', data: {}, slugs: new Set(['real-anchor']) }],
  ])
  const tasks = new Map([
    [
      'T-0001',
      {
        id: 'T-0001',
        relPath: 'plan/tasks/T-0001-ghost.md',
        body: '',
        data: {
          id: 'T-0001', title: 'Ghost ref', milestone: 'M0', size: 'S', depends_on: [],
          design_refs: ['design/00-a.md#ghost-anchor'], data_contracts: [], assets: [],
        },
      },
    ],
  ])
  const findings = checkPlan(fixture('clean'), { tasks, shards, index: new Map(), entries: [] })
  const messages = findings.map((f) => f.message)
  assert.ok(messages.some((m) => /dangling design_ref anchor: design\/00-a\.md#ghost-anchor/.test(m)))
  assert.ok(messages.some((m) => /shard 00-a is cited by no task/.test(m)))
})

test('a data/-prefixed design_ref is validated against the data index, not the shard map', () => {
  const shards = new Map() // no shards at all: proves the data/ branch never touches shards.get()
  const index = new Map([['data/curves.json', { stamina_regen: { base: 1 } }]])
  const tasks = new Map([
    [
      'T-0001',
      {
        id: 'T-0001',
        relPath: 'plan/tasks/T-0001-data-good.md',
        body: '',
        data: {
          id: 'T-0001', title: 'Good data ref', milestone: 'M0', size: 'S', depends_on: [],
          design_refs: ['data/curves.json#stamina_regen.base'], data_contracts: [], assets: [],
        },
      },
    ],
    [
      'T-0002',
      {
        id: 'T-0002',
        relPath: 'plan/tasks/T-0002-data-bad.md',
        body: '',
        data: {
          id: 'T-0002', title: 'Bad data ref', milestone: 'M0', size: 'S', depends_on: [],
          design_refs: ['data/curves.json#stamina_regen.nonexistent'], data_contracts: [], assets: [],
        },
      },
    ],
  ])
  const findings = checkPlan(fixture('clean'), { tasks, shards, index, entries: [] })
  const goodTaskFindings = findings.filter((f) => f.file === 'plan/tasks/T-0001-data-good.md')
  assert.deepEqual(goodTaskFindings, []) // no false positive on the valid ref
  const messages = findings.map((f) => f.message)
  assert.ok(messages.some((m) => /dangling data design_ref: data\/curves\.json#stamina_regen\.nonexistent/.test(m)))
  assert.equal(messages.some((m) => /design_ref target not found/.test(m)), false) // never routed through the shard map
})
