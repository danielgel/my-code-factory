import fs from 'node:fs'
import path from 'node:path'
import { parseFrontmatter } from './frontmatter.mjs'
import { finding } from './report.mjs'
import { findCycles, findUnknownDeps } from './graph.mjs'

export const REQUIRED_SHARD_KEYS = [
  'id',
  'title',
  'status',
  'owner',
  'depends_on',
  'data_files',
  'pillars',
  'open_questions',
  'version',
]

export const VALID_STATUS = ['draft', 'reviewed', 'locked']

// These three keys are contracted to be lists. The frontmatter parser is a YAML
// subset that happily returns a bare string for `depends_on: 01-core-loop` (no
// brackets) or an empty string for `depends_on:` (no value): both routine LLM
// authoring mistakes. Silently treating either as `[]` would hide a real error;
// reporting it here, once, keeps every downstream consumer (checkShardGraph,
// coverage, traceability) from ever seeing a non-array value.
export const LIST_SHARD_KEYS = ['depends_on', 'data_files', 'pillars']

const SHARD_FILENAME = /^\d\d-[a-z0-9-]+\.md$/

export function slugify(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s/g, '-')
}

// Headings inside fenced code blocks are not headings. Tracking the fence state is
// the difference between a working anchor index and one that invents anchors from
// example markdown. Shared here because refs, citations, and prose checks all need
// the same fence-aware line iteration.
export function* eachProseLine(body) {
  let fenced = false
  const lines = body.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i]
    if (/^\s*(```|~~~)/.test(text)) {
      fenced = !fenced
      continue
    }
    if (fenced) continue
    yield { line: i + 1, text }
  }
}

function headingSlugs(body) {
  const slugs = new Set()
  for (const { text } of eachProseLine(body)) {
    const m = /^(#{1,6})\s+(.*\S)\s*$/.exec(text)
    if (m) slugs.add(slugify(m[2]))
  }
  return slugs
}

export function loadShards(gameDir) {
  const designDir = path.join(gameDir, 'design')
  const findings = []
  const shards = new Map()
  if (!fs.existsSync(designDir)) {
    findings.push(
      finding({ severity: 'blocking', check: 'layout', file: 'design/', message: 'design/ not found' }),
    )
    return { shards, findings }
  }
  // Recursive so design/adr/*.md is visible to the exclusion below: a flat
  // readdir would never see it, but it would also never see a misnamed file
  // dropped into some other stray subdirectory, which is exactly the class of
  // mistake this check exists to catch.
  const allMd = fs
    .readdirSync(designDir, { recursive: true })
    .filter((f) => f.endsWith('.md'))
    .sort()
  const files = allMd.filter((f) => SHARD_FILENAME.test(f))
  for (const f of allMd) {
    if (SHARD_FILENAME.test(f)) continue
    if (f === 'GDD_INDEX.md') continue
    if (f === 'adr' || f.startsWith('adr/') || f.startsWith('adr\\')) continue
    findings.push(
      finding({
        severity: 'blocking',
        check: 'layout',
        file: `design/${f}`,
        message: `filename does not match shard pattern NN-name.md: ${f}`,
      }),
    )
  }
  for (const file of files) {
    const abs = path.join(designDir, file)
    const relPath = `design/${file}`
    const parsed = parseFrontmatter(fs.readFileSync(abs, 'utf8'))
    if (!parsed.ok) {
      findings.push(finding({ severity: 'blocking', check: 'frontmatter', file: relPath, message: parsed.error }))
      continue
    }
    for (const key of REQUIRED_SHARD_KEYS) {
      if (!(key in parsed.data)) {
        findings.push(
          finding({ severity: 'blocking', check: 'frontmatter', file: relPath, message: `missing required key: ${key}` }),
        )
      }
    }
    for (const key of LIST_SHARD_KEYS) {
      if (key in parsed.data && !Array.isArray(parsed.data[key])) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'frontmatter',
            file: relPath,
            message: `${key} must be a list, got: ${JSON.stringify(parsed.data[key])}`,
          }),
        )
      }
    }
    const expectedId = file.replace(/\.md$/, '')
    if (parsed.data.id !== undefined && parsed.data.id !== expectedId) {
      findings.push(
        finding({
          severity: 'blocking',
          check: 'frontmatter',
          file: relPath,
          message: `id "${parsed.data.id}" does not match filename "${expectedId}"`,
        }),
      )
    }
    if (parsed.data.status !== undefined && !VALID_STATUS.includes(parsed.data.status)) {
      findings.push(
        finding({
          severity: 'blocking',
          check: 'frontmatter',
          file: relPath,
          message: `invalid status "${parsed.data.status}" (expected ${VALID_STATUS.join(' | ')})`,
        }),
      )
    }
    shards.set(expectedId, {
      id: expectedId,
      path: abs,
      relPath,
      data: parsed.data,
      body: parsed.body,
      bodyOffset: parsed.bodyOffset,
      slugs: headingSlugs(parsed.body),
    })
  }
  return { shards, findings }
}

export function checkShardGraph(shards) {
  const findings = []
  const edges = new Map(
    [...shards.values()].map((s) => [s.id, Array.isArray(s.data.depends_on) ? s.data.depends_on.map(String) : []]),
  )
  for (const { id, dep } of findUnknownDeps(edges)) {
    findings.push(
      finding({
        severity: 'blocking',
        check: 'graph',
        file: shards.get(id).relPath,
        message: `depends_on names an unknown shard: ${dep}`,
      }),
    )
  }
  for (const cycle of findCycles(edges)) {
    findings.push(
      finding({
        severity: 'blocking',
        check: 'graph',
        file: shards.get(cycle[0]).relPath,
        message: `depends_on cycle: ${cycle.join(' -> ')}`,
      }),
    )
  }
  return findings
}
