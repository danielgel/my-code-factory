import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadShards } from '../lib/shards.mjs'
import { loadSources, loadResearchFiles, extractClaimIds, checkCitations } from '../lib/citations.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = (name) => path.join(here, 'fixtures', name)

test('loadSources reads IDs from the registry table', () => {
  const { ids, findings } = loadSources(fixture('clean'))
  assert.equal(findings.length, 0)
  assert.deepEqual([...ids].sort(), ['M-01', 'M-02'])
})

test('missing registry is blocking', () => {
  const { ids, findings } = loadSources(fixture('does-not-exist'))
  assert.equal(ids.size, 0)
  assert.equal(findings.length, 1)
  assert.match(findings[0].message, /00-sources\.md not found/)
})

test('extractClaimIds finds bracketed IDs with line numbers', () => {
  const found = extractClaimIds('intro\nclaim [M-04] and [M-12] here')
  assert.deepEqual(found, [
    { id: 'M-04', line: 2 },
    { id: 'M-12', line: 2 },
  ])
})

test('claim IDs inside fenced blocks are ignored', () => {
  assert.deepEqual(extractClaimIds('```\n[M-99]\n```'), [])
})

test('clean fixture has no citation findings', () => {
  const { shards } = loadShards(fixture('clean'))
  const { ids } = loadSources(fixture('clean'))
  assert.deepEqual(checkCitations(shards, ids), [])
})

test('a bracketed task ID is not mistaken for a claim ID', () => {
  // Task IDs are T-NNNN (four digits); claim IDs are two or three. Without the
  // upper digit bound this yields a false-positive blocking finding, because a
  // task ID is never registered in research/00-sources.md.
  assert.deepEqual(extractClaimIds('deferred to [T-0042] next milestone'), [])
  assert.deepEqual(extractClaimIds('supported by [C-113] and [M-04]'), [
    { id: 'C-113', line: 1 },
    { id: 'M-04', line: 1 },
  ])
})

test('unregistered claim ID is blocking and registered one is not', () => {
  const { shards } = loadShards(fixture('uncited'))
  const { ids } = loadSources(fixture('uncited'))
  const findings = checkCitations(shards, ids)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].severity, 'blocking')
  assert.match(findings[0].message, /M-99/)
})

test('loadSources merges a main registry with per-lens registry files', () => {
  // The other agent is changing production so each researcher writes their own
  // research/00-sources-<lens>.md, concatenated into research/00-sources.md by the
  // orchestrator afterward. loadSources must work in both the pre- and
  // post-concatenation shape, so it also merges any 00-sources-*.md files directly.
  const { ids, findings } = loadSources(fixture('lens-sources'))
  assert.equal(findings.length, 0)
  assert.deepEqual([...ids].sort(), ['E-01', 'M-01'])
})

test('an empty or malformed registry is a blocking finding, not indistinguishable from absent', () => {
  const { ids, findings } = loadSources(fixture('empty-registry'))
  assert.equal(ids.size, 0)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].severity, 'blocking')
  assert.match(findings[0].message, /registers no claim IDs/)
})

test('loadResearchFiles reads research/*.md, excluding the registry files', () => {
  const files = loadResearchFiles(fixture('research-claims'))
  assert.deepEqual(files.map((f) => f.relPath), ['research/01-market.md'])
})

test('loadResearchFiles returns [] for the clean fixture (no non-registry research files)', () => {
  assert.deepEqual(loadResearchFiles(fixture('clean')), [])
})

test('an unregistered claim ID in research/*.md is blocking (I9)', () => {
  // lib/citations.mjs used to scan only design shards. The spec rule is written
  // about research/ ("every factual assertion in research/ gets an ID registered in
  // research/00-sources.md"), and that surface was never checked at all.
  const { ids } = loadSources(fixture('research-claims'))
  const researchFiles = loadResearchFiles(fixture('research-claims'))
  const findings = checkCitations(new Map(), ids, researchFiles)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].severity, 'blocking')
  assert.equal(findings[0].file, 'research/01-market.md')
  assert.match(findings[0].message, /M-99/)
})

test('claim IDs inside fenced blocks in research files are ignored, same as shards', () => {
  const { ids } = loadSources(fixture('research-claims'))
  const researchFiles = loadResearchFiles(fixture('research-claims'))
  const messages = checkCitations(new Map(), ids, researchFiles).map((f) => f.message).join('\n')
  assert.equal(/M-77/.test(messages), false)
})
