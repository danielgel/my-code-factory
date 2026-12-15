import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { runChecks } from '../validate.mjs'

const exec = promisify(execFile)
const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const fixture = (name) => path.join(here, 'fixtures', name)
const noAjv = async () => null

async function run(args) {
  try {
    const { stdout, stderr } = await exec(process.execPath, [path.join(root, 'validate.mjs'), ...args], { cwd: root })
    return { code: 0, stdout: stdout + stderr }
  } catch (err) {
    return { code: err.code, stdout: (err.stdout ?? '') + (err.stderr ?? '') }
  }
}

test('design phase on the clean fixture exits 0', async () => {
  const { code, stdout } = await run([fixture('clean'), '--phase', 'design'])
  assert.equal(code, 0)
  assert.match(stdout, /no findings/i)
})

test('plan phase on the clean fixture exits 0', async () => {
  const { code } = await run([fixture('clean'), '--phase', 'plan'])
  assert.equal(code, 0)
})

test('blocking findings exit 2', async () => {
  const { code, stdout } = await run([fixture('no-rubric'), '--phase', 'design'])
  assert.equal(code, 2)
  assert.match(stdout, /BLOCKING/)
})

test('design phase does not run plan checks', async () => {
  const findings = await runChecks(fixture('no-rubric'), 'design', { validatorFactory: noAjv })
  assert.equal(findings.some((f) => f.check === 'coverage'), false)
})

test('plan phase includes design checks', async () => {
  const findings = await runChecks(fixture('bad-plan'), 'plan', { validatorFactory: noAjv })
  assert.ok(findings.some((f) => f.check === 'coverage'))
  assert.ok(findings.some((f) => f.check === 'rubric' || f.check === 'citations' || f.check === 'refs'))
})

test('--json emits a parseable report', async () => {
  const { stdout } = await run([fixture('no-rubric'), '--phase', 'design', '--json'])
  const parsed = JSON.parse(stdout)
  assert.equal(parsed.phase, 'design')
  assert.ok(Array.isArray(parsed.findings))
  assert.equal(parsed.exitCode, 2)
})

test('the design phase includes the shard depends_on graph check', async () => {
  // Regression guard: graph.mjs existed but was wired only into the plan phase,
  // leaving the spec's design-phase depends_on check unimplemented. A module
  // that is never called is indistinguishable from one that does not exist.
  const findings = await runChecks(fixture('clean'), 'design', { validatorFactory: noAjv })
  assert.equal(findings.some((f) => f.check === 'graph'), false)  // clean fixture is acyclic
  const mod = await import('../lib/shards.mjs')
  assert.equal(typeof mod.checkShardGraph, 'function')
  const cyclic = new Map([
    ['00-a', { id: '00-a', relPath: 'design/00-a.md', data: { depends_on: ['01-b'] } }],
    ['01-b', { id: '01-b', relPath: 'design/01-b.md', data: { depends_on: ['00-a'] } }],
  ])
  assert.equal(mod.checkShardGraph(cyclic).length, 1)
})

test('an unknown phase exits 2 with a usage message', async () => {
  const { code, stdout } = await run([fixture('clean'), '--phase', 'wishful'])
  assert.equal(code, 2)
  assert.match(stdout, /unknown phase/i)
})

test('gameDir is found regardless of flag order', async () => {
  const trailing = await run([fixture('clean'), '--phase', 'design'])
  const leading = await run(['--phase', 'design', fixture('clean')])
  assert.equal(trailing.code, 0)
  assert.equal(leading.code, 0)
})

test('a missing gameDir argument exits 2 with usage', async () => {
  const { code, stdout } = await run([])
  assert.equal(code, 2)
  assert.match(stdout, /usage/i)
})

test('a non-array depends_on yields a blocking finding and exit 2, not a crash at exit 1', async () => {
  // C5 end-to-end probe: before the fix, `depends_on: 01-core-loop` (unbracketed)
  // threw inside checkShardGraph's `.map(String)`, which was an uncaught rejection
  // in main(): Node's default exit code for that is 1, the code the skill documents
  // as "warnings only, proceed." A crashed validator must never look like a pass.
  const { code, stdout } = await run([fixture('bad-list-keys'), '--phase', 'design'])
  assert.equal(code, 2)
  assert.match(stdout, /BLOCKING/)
  assert.match(stdout, /depends_on must be a list, got: "01-core-loop"/)
})

test('an internal crash (not a validation finding) exits 2 with an error message, never 1', async () => {
  // fixtures/crash-design/design is a regular file, not a directory, so
  // loadShards' readdirSync throws ENOTDIR: an error no amount of frontmatter
  // validation can pre-empt. main()'s try/catch must still turn that into exit 2.
  const { code, stdout } = await run([fixture('crash-design'), '--phase', 'design'])
  assert.equal(code, 2)
  assert.match(stdout, /internal error/i)
})
