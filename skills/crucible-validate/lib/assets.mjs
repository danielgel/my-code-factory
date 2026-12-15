import fs from 'node:fs'
import path from 'node:path'
import { finding } from './report.mjs'

const MANIFEST = 'assets/asset-manifest.json'

export function loadManifest(gameDir) {
  const abs = path.join(gameDir, MANIFEST)
  if (!fs.existsSync(abs)) return { entries: [], findings: [] }
  try {
    const parsed = JSON.parse(fs.readFileSync(abs, 'utf8'))
    if (!Array.isArray(parsed)) {
      return {
        entries: [],
        findings: [finding({ severity: 'blocking', check: 'assets', file: MANIFEST, message: 'manifest must be a JSON array' })],
      }
    }
    return { entries: parsed, findings: [] }
  } catch (err) {
    return {
      entries: [],
      findings: [finding({ severity: 'blocking', check: 'assets', file: MANIFEST, message: `invalid JSON: ${err.message}` })],
    }
  }
}

export function checkAssetsDesign(gameDir, entries, shards) {
  const findings = []
  const seen = new Set()
  const blocking = (message) => finding({ severity: 'blocking', check: 'assets', file: MANIFEST, message })

  for (const entry of entries) {
    const id = entry.id ?? '<missing id>'
    if (!entry.id) findings.push(blocking('entry is missing an id'))
    else if (seen.has(entry.id)) findings.push(blocking(`duplicate asset id: ${entry.id}`))
    else seen.add(entry.id)

    for (const key of ['class', 'design_ref', 'spec', 'prompt_file', 'acceptance']) {
      if (!(key in entry)) findings.push(blocking(`${id}: missing required key: ${key}`))
    }

    if (typeof entry.acceptance !== 'string' || entry.acceptance.trim() === '') {
      findings.push(blocking(`${id}: empty acceptance: a generated asset with no acceptance criterion cannot be reviewed`))
    }

    if (entry.prompt_file && !fs.existsSync(path.join(gameDir, entry.prompt_file))) {
      findings.push(blocking(`${id}: prompt file not found: ${entry.prompt_file}`))
    }

    if (typeof entry.design_ref === 'string') {
      const [file, anchor] = entry.design_ref.split('#')
      const shard = shards.get(path.basename(file ?? '', '.md'))
      if (!shard) findings.push(blocking(`${id}: design_ref target not found: ${file}`))
      else if (anchor && !shard.slugs.has(anchor)) {
        findings.push(blocking(`${id}: dangling design_ref anchor: #${anchor}`))
      }
    }
  }
  return findings
}

export function checkAssetsPlan(entries, tasks) {
  const findings = []
  const blocking = (message) => finding({ severity: 'blocking', check: 'assets', file: MANIFEST, message })
  for (const entry of entries) {
    const id = entry.id ?? '<missing id>'
    const claimed = Array.isArray(entry.tasks) ? entry.tasks : []
    if (claimed.length === 0) {
      findings.push(blocking(`${id}: claimed by no task: nothing in the plan generates this asset`))
      continue
    }
    for (const taskId of claimed) {
      if (!tasks.has(taskId)) findings.push(blocking(`${id}: unknown task: ${taskId}`))
    }
  }
  return findings
}
