import fs from 'node:fs'
import path from 'node:path'
import { eachProseLine } from './shards.mjs'
import { finding } from './report.mjs'

// Claim IDs are a letter plus TWO OR THREE digits: [M-04], [C-113]. The digit
// bound is load-bearing, not cosmetic: task IDs are a letter plus FOUR digits
// (T-0042), so `\d{2,}` would match a bracketed task ID and emit a false-positive
// blocking finding, since task IDs are never in the source registry. A blocking
// finding on a non-problem stalls a checkpoint, which is the failure mode this
// whole validator is supposed to avoid. `lib/prose.mjs` relies on the same
// two-shapes-cannot-collide rule.
const CLAIM_ID = /\[([A-Z]-\d{2,3})\]/g
const REGISTRY_ROW = /^\|\s*([A-Z]-\d{2,3})\s*\|/

const RESEARCH_DIR = 'research'
const SOURCES_MAIN = '00-sources.md'
// Per-lens registries. Each researcher writes their own `research/00-sources-<lens>.md`
// and the orchestrator concatenates them into `research/00-sources.md` afterward.
// Reading both shapes here means the check works identically before and after that
// concatenation step, instead of racing it.
const SOURCES_LENS = /^00-sources-[a-z0-9-]+\.md$/
const MAIN_REL = `${RESEARCH_DIR}/${SOURCES_MAIN}`

function isRegistryFile(name) {
  return name === SOURCES_MAIN || SOURCES_LENS.test(name)
}

export function loadSources(gameDir) {
  const dir = path.join(gameDir, RESEARCH_DIR)
  const ids = new Set()
  const findings = []

  if (!fs.existsSync(dir)) {
    findings.push(finding({ severity: 'blocking', check: 'citations', file: MAIN_REL, message: `${MAIN_REL} not found` }))
    return { ids, findings }
  }

  const registryFiles = fs.readdirSync(dir).filter(isRegistryFile).sort()
  if (registryFiles.length === 0) {
    findings.push(finding({ severity: 'blocking', check: 'citations', file: MAIN_REL, message: `${MAIN_REL} not found` }))
    return { ids, findings }
  }

  for (const file of registryFiles) {
    for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
      const m = REGISTRY_ROW.exec(line.trim())
      if (m) ids.add(m[1])
    }
  }

  if (ids.size === 0) {
    findings.push(
      finding({
        severity: 'blocking',
        check: 'citations',
        file: MAIN_REL,
        message: `${registryFiles.map((f) => `${RESEARCH_DIR}/${f}`).join(', ')} exists but registers no claim IDs: an empty or malformed registry is indistinguishable from an absent one`,
      }),
    )
  }

  return { ids, findings }
}

// research/01-*.md .. 05-*.md (and any other research prose, e.g. 06-synthesis.md)
// are the surface the citation rule is actually written about: "every factual
// assertion in research/ gets an ID registered in research/00-sources.md". The
// registry files themselves are excluded: they are the answer key, not prose to
// be checked against it.
export function loadResearchFiles(gameDir) {
  const dir = path.join(gameDir, RESEARCH_DIR)
  const files = []
  if (!fs.existsSync(dir)) return files
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    if (isRegistryFile(file)) continue
    files.push({ relPath: `${RESEARCH_DIR}/${file}`, body: fs.readFileSync(path.join(dir, file), 'utf8') })
  }
  return files
}

export function extractClaimIds(body) {
  const out = []
  for (const { line, text } of eachProseLine(body)) {
    CLAIM_ID.lastIndex = 0
    let m
    while ((m = CLAIM_ID.exec(text)) !== null) out.push({ id: m[1], line })
  }
  return out
}

export function checkCitations(shards, ids, researchFiles = []) {
  const findings = []
  for (const shard of shards.values()) {
    for (const { id, line } of extractClaimIds(shard.body)) {
      if (!ids.has(id)) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'citations',
            file: shard.relPath,
            line: shard.bodyOffset + line,
            message: `claim ID ${id} is not registered in research/00-sources.md`,
          }),
        )
      }
    }
  }
  for (const file of researchFiles) {
    for (const { id, line } of extractClaimIds(file.body)) {
      if (!ids.has(id)) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'citations',
            file: file.relPath,
            line,
            message: `claim ID ${id} is not registered in research/00-sources.md`,
          }),
        )
      }
    }
  }
  return findings
}
