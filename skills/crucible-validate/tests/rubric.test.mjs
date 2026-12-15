import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadShards } from '../lib/shards.mjs'
import { REQUIRED_HEADINGS, checkRubric } from '../lib/rubric.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)

test('required headings are the four mechanical rubric items', () => {
  assert.deepEqual(REQUIRED_HEADINGS, ['worked-example', 'anti-goals', 'tuning-knobs', 'open-questions'])
})

test('clean fixture satisfies the rubric', () => {
  const { shards } = loadShards(fixture('clean'))
  assert.deepEqual(checkRubric(shards), [])
})

test('each missing heading is one blocking finding', () => {
  const { shards } = loadShards(fixture('no-rubric'))
  const findings = checkRubric(shards)
  assert.equal(findings.length, 2)
  assert.ok(findings.every((f) => f.severity === 'blocking' && f.check === 'rubric'))
  assert.ok(findings.some((f) => /tuning-knobs/.test(f.message)))
  assert.ok(findings.some((f) => /open-questions/.test(f.message)))
})

test('findings name the shard they came from', () => {
  const { shards } = loadShards(fixture('no-rubric'))
  assert.equal(checkRubric(shards)[0].file, 'design/00-vision-pillars.md')
})
