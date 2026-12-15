import { test } from 'node:test'
import assert from 'node:assert/strict'
import { finding, formatFindings, exitCodeFor } from '../lib/report.mjs'

test('finding defaults line to null and preserves fields', () => {
  const f = finding({ severity: 'blocking', check: 'frontmatter', file: 'design/02-combat.md', message: 'missing id' })
  assert.deepEqual(f, {
    severity: 'blocking',
    check: 'frontmatter',
    file: 'design/02-combat.md',
    line: null,
    message: 'missing id',
  })
})

test('finding rejects an unknown severity', () => {
  assert.throws(
    () => finding({ severity: 'catastrophic', check: 'c', file: 'f', message: 'm' }),
    /unknown severity/i,
  )
})

test('exit code is 0 clean, 1 warnings only, 2 any blocking', () => {
  const warn = finding({ severity: 'warning', check: 'prose', file: 'f', message: 'm' })
  const block = finding({ severity: 'blocking', check: 'refs', file: 'f', message: 'm' })
  assert.equal(exitCodeFor([]), 0)
  assert.equal(exitCodeFor([warn]), 1)
  assert.equal(exitCodeFor([warn, block]), 2)
})

test('format groups by severity and includes line when present', () => {
  const out = formatFindings([
    finding({ severity: 'blocking', check: 'refs', file: 'design/02-combat.md', line: 12, message: 'dangling anchor #stamina' }),
    finding({ severity: 'warning', check: 'prose', file: 'design/02-combat.md', message: '30 damage' }),
  ])
  assert.match(out, /BLOCKING \(1\)/)
  assert.match(out, /design\/02-combat\.md:12/)
  assert.match(out, /WARNING \(1\)/)
  assert.match(out, /\[refs\]/)
})

test('format reports a clean run explicitly', () => {
  assert.match(formatFindings([]), /no findings/i)
})
