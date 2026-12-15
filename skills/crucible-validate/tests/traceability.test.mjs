import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { buildTraceability } from '../traceability.mjs'

const exec = promisify(execFile)
const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const fixture = (name) => path.join(here, 'fixtures', name)

test('design phase lists pillars, shards, data and assets but no tasks', () => {
  const out = buildTraceability(fixture('clean'), 'design')
  assert.match(out, /^# Traceability/m)
  assert.match(out, /phase: design/)
  assert.match(out, /P1/)
  assert.match(out, /design\/01-core-loop\.md/)
  assert.match(out, /data\/curves\.json/)
  assert.match(out, /vfx-telegraph-slash/)
  assert.equal(/T-0051/.test(out), false)
})

test('plan phase adds task and milestone rows', () => {
  const out = buildTraceability(fixture('clean'), 'plan')
  assert.match(out, /phase: plan/)
  assert.match(out, /T-0051/)
  assert.match(out, /\[M3\]/)
})

test('gaps are marked explicitly rather than omitted', () => {
  const out = buildTraceability(fixture('bad-plan'), 'plan')
  assert.match(out, /01-core-loop/)
  assert.match(out, /NO TASKS/)
})

test('output is stable across runs', () => {
  assert.equal(buildTraceability(fixture('clean'), 'plan'), buildTraceability(fixture('clean'), 'plan'))
})

test('an internal crash exits 2 with an error message, never 1 (C5b)', async () => {
  // Same reasoning as validate.mjs: fixtures/crash-design/design is a file, not a
  // directory, so loadShards' readdirSync throws ENOTDIR inside buildTraceability.
  // main()'s try/catch must turn that into exit 2, not an uncaught crash.
  try {
    const { stdout, stderr } = await exec(
      process.execPath, [path.join(root, 'traceability.mjs'), fixture('crash-design'), '--phase', 'design'], { cwd: root },
    )
    assert.fail(`expected non-zero exit, got success: ${stdout}${stderr}`)
  } catch (err) {
    assert.equal(err.code, 2)
    assert.match(err.stderr, /internal error/i)
  }
})
