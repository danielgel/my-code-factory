import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadDataIndex } from '../lib/refs.mjs'
import { loadSchemas, checkAgainstSubset, checkData } from '../lib/data.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)
const noAjv = async () => null

test('loadSchemas keys by the governed data path', () => {
  const { schemas, findings } = loadSchemas(fixture('clean'))
  assert.equal(findings.length, 0)
  assert.ok(schemas.has('data/curves.json'))
  assert.equal(schemas.get('data/curves.json').type, 'object')
})

test('fallback subset check passes on conforming data', () => {
  const { schemas } = loadSchemas(fixture('clean'))
  const { index } = loadDataIndex(fixture('clean'))
  const findings = checkAgainstSubset(index.get('data/curves.json'), schemas.get('data/curves.json'), 'data/curves.json', '')
  assert.deepEqual(findings, [])
})

test('fallback subset check reports missing keys and wrong types', () => {
  const { schemas } = loadSchemas(fixture('bad-data'))
  const { index } = loadDataIndex(fixture('bad-data'))
  const findings = checkAgainstSubset(index.get('data/curves.json'), schemas.get('data/curves.json'), 'data/curves.json', '')
  const messages = findings.map((f) => f.message).join('\n')
  assert.equal(findings.length, 3)
  assert.ok(findings.every((f) => f.severity === 'blocking'))
  assert.match(messages, /missing required property: xp_curve/)
  assert.match(messages, /missing required property: per_level/)
  assert.match(messages, /stamina_regen\.base.*expected number, got string/)
})

test('fallback subset check recurses into array items', () => {
  // The items branch is not speculative: assets/asset-manifest.json is a JSON array,
  // and data/skills.json and data/enemies.json hold arrays of records. Production
  // exercises this path, so it gets a test rather than being trimmed by YAGNI.
  const schema = {
    type: 'object',
    required: ['skills'],
    properties: {
      skills: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'cost'],
          properties: { id: { type: 'string' }, cost: { type: 'number' } },
        },
      },
    },
  }
  const value = {
    skills: [
      { id: 'fireball', cost: 30 },
      { id: 'heal', cost: 'ten' },
      { cost: 5 },
    ],
  }
  const findings = checkAgainstSubset(value, schema, 'data/skills.json', '')
  const messages = findings.map((f) => f.message).join('\n')
  assert.equal(findings.length, 2)
  assert.match(messages, /skills\[1\]\.cost: expected number, got string/)
  assert.match(messages, /skills\[2\]: missing required property: id/)
})

test('checkData uses the fallback when ajv is unavailable', async () => {
  const { index } = loadDataIndex(fixture('bad-data'))
  const findings = await checkData(fixture('bad-data'), index, { validatorFactory: noAjv })
  assert.equal(findings.length, 3)
})

test('checkData uses ajv when the factory supplies it', async () => {
  const fakeAjv = {
    compile: () => {
      const fn = () => false
      fn.errors = [{ instancePath: '/stamina_regen/base', message: 'must be number' }]
      return fn
    },
  }
  const { index } = loadDataIndex(fixture('bad-data'))
  const findings = await checkData(fixture('bad-data'), index, { validatorFactory: async () => fakeAjv })
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /stamina_regen\/base.*must be number/)
})

test('a schema governing a data file that does not exist is blocking', async () => {
  const { schemas } = loadSchemas(fixture('clean'))
  assert.ok(schemas.has('data/curves.json'))
  const findings = await checkData(fixture('clean'), new Map(), { validatorFactory: noAjv })
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /governed data file not found/)
})

test('clean fixture passes end to end', async () => {
  const { index } = loadDataIndex(fixture('clean'))
  assert.deepEqual(await checkData(fixture('clean'), index, { validatorFactory: noAjv }), [])
})
