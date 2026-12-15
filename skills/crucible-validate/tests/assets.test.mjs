import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadShards } from '../lib/shards.mjs'
import { loadManifest, checkAssetsDesign, checkAssetsPlan } from '../lib/assets.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)

test('loadManifest returns entries and no findings for a valid manifest', () => {
  const { entries, findings } = loadManifest(fixture('clean'))
  assert.equal(findings.length, 0)
  assert.equal(entries.length, 1)
  assert.equal(entries[0].id, 'vfx-telegraph-slash')
})

test('a missing manifest is not a finding: assets are optional', () => {
  const { entries, findings } = loadManifest(fixture('no-rubric'))
  assert.deepEqual(entries, [])
  assert.deepEqual(findings, [])
})

test('clean fixture passes the design-phase asset checks', () => {
  const { shards } = loadShards(fixture('clean'))
  const { entries } = loadManifest(fixture('clean'))
  assert.deepEqual(checkAssetsDesign(fixture('clean'), entries, shards), [])
})

test('design-phase checks catch missing prompts, dangling refs, empty acceptance, duplicate ids', () => {
  const { shards } = loadShards(fixture('bad-assets'))
  const { entries } = loadManifest(fixture('bad-assets'))
  const messages = checkAssetsDesign(fixture('bad-assets'), entries, shards).map((f) => f.message).join('\n')
  assert.match(messages, /prompt file not found: assets\/prompts\/vfx-missing-prompt\.md/)
  assert.match(messages, /prompt file not found: assets\/prompts\/also-missing\.md/)
  assert.match(messages, /dangling design_ref anchor: #ghost-anchor/)
  assert.match(messages, /empty acceptance/)
  assert.match(messages, /duplicate asset id: vfx-missing-prompt/)
})

test('plan-phase check requires at least one existing task per asset', () => {
  const { entries } = loadManifest(fixture('bad-assets'))
  const tasks = new Map([['T-0051', { id: 'T-0051' }]])
  const messages = checkAssetsPlan(entries, tasks).map((f) => f.message).join('\n')
  assert.match(messages, /claimed by no task/)
  assert.match(messages, /unknown task: T-9999/)
})

test('plan-phase check passes when the claiming task exists', () => {
  const { entries } = loadManifest(fixture('clean'))
  const tasks = new Map([['T-0051', { id: 'T-0051' }]])
  assert.deepEqual(checkAssetsPlan(entries, tasks), [])
})

test('acceptance: null is blocking, not silently accepted', () => {
  // I7: `typeof null !== 'string'` skipped the old empty-string check entirely, so a
  // manifest entry with `"acceptance": null` produced no findings at all: an
  // unreviewable generated asset slipped past the gate clean.
  const { shards } = loadShards(fixture('clean'))
  const entry = {
    id: 'vfx-null-acceptance',
    class: 'vfx-sheet',
    tasks: ['T-0051'],
    design_ref: 'design/00-vision-pillars.md#p1-readable-at-a-glance',
    spec: {},
    prompt_file: null,
    acceptance: null,
  }
  const findings = checkAssetsDesign(fixture('clean'), [entry], shards)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].severity, 'blocking')
  assert.match(findings[0].message, /empty acceptance/)
})

test('a non-string acceptance (number or array) is also blocking', () => {
  const { shards } = loadShards(fixture('clean'))
  const base = {
    class: 'vfx-sheet',
    design_ref: 'design/00-vision-pillars.md#p1-readable-at-a-glance',
    spec: {},
    prompt_file: null,
  }
  for (const acceptance of [42, []]) {
    const findings = checkAssetsDesign(fixture('clean'), [{ ...base, id: `x-${JSON.stringify(acceptance)}`, acceptance }], shards)
    assert.equal(findings.filter((f) => /empty acceptance/.test(f.message)).length, 1)
  }
})
