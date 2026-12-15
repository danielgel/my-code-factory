#!/usr/bin/env node
import fs from 'node:fs'
import { loadShards, checkShardGraph } from './lib/shards.mjs'
import { loadDataIndex, checkRefs } from './lib/refs.mjs'
import { loadSources, loadResearchFiles, checkCitations } from './lib/citations.mjs'
import { checkRubric } from './lib/rubric.mjs'
import { checkData } from './lib/data.mjs'
import { checkProse } from './lib/prose.mjs'
import { loadManifest, checkAssetsDesign } from './lib/assets.mjs'
import { loadTasks, checkPlan } from './lib/plan.mjs'
import { formatFindings, exitCodeFor } from './lib/report.mjs'

export const PHASES = ['design', 'plan']

export async function runChecks(gameDir, phase, opts = {}) {
  const findings = []

  const { shards, findings: shardFindings } = loadShards(gameDir)
  findings.push(...shardFindings)

  const { index, findings: dataFindings } = loadDataIndex(gameDir)
  findings.push(...dataFindings)

  const { ids, findings: sourceFindings } = loadSources(gameDir)
  findings.push(...sourceFindings)
  const researchFiles = loadResearchFiles(gameDir)

  const { entries, findings: manifestFindings } = loadManifest(gameDir)
  findings.push(...manifestFindings)

  findings.push(...checkShardGraph(shards))
  findings.push(...checkRefs(shards, index))
  findings.push(...checkCitations(shards, ids, researchFiles))
  findings.push(...checkRubric(shards))
  findings.push(...(await checkData(gameDir, index, opts)))
  findings.push(...checkProse(shards))
  findings.push(...checkAssetsDesign(gameDir, entries, shards))

  if (phase === 'plan') {
    const { tasks, findings: taskFindings } = loadTasks(gameDir)
    findings.push(...taskFindings)
    findings.push(...checkPlan(gameDir, { tasks, shards, index, entries }))
  }

  return findings
}

function usage(message) {
  console.log(`${message}\n\nusage: node validate.mjs <gameDir> --phase <design|plan> [--json]`)
  process.exit(2)
}

async function main(argv) {
  const args = argv.slice(2)
  if (args.length === 0) usage('missing gameDir')

  // First non-flag token, not args[0]: `--phase design <dir>` is at least as natural a
  // word order as `<dir> --phase design`, and positional-only parsing turns the former
  // into the misleading error `gameDir not found: --phase`. These are surfaces a human
  // types by hand, so they tolerate either order.
  const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--phase')
  const gameDir = positional[0]
  const phaseIndex = args.indexOf('--phase')
  const phase = phaseIndex === -1 ? 'design' : args[phaseIndex + 1]
  const asJson = args.includes('--json')

  if (!PHASES.includes(phase)) usage(`unknown phase: ${phase}`)
  if (!fs.existsSync(gameDir)) usage(`gameDir not found: ${gameDir}`)

  // An unexpected crash here must never be reportable as exit 1 ("warnings only,
  // proceed"): the documented contract reads exit 1 as safe to proceed on, so a
  // crash landing there is indistinguishable from a clean pass. Exit 2 is the only
  // code that always means "do not proceed," so that is where an internal error goes.
  try {
    const findings = await runChecks(gameDir, phase)
    const code = exitCodeFor(findings)

    if (asJson) {
      console.log(JSON.stringify({ gameDir, phase, exitCode: code, findings }, null, 2))
    } else {
      console.log(`crucible-validate  phase=${phase}  gameDir=${gameDir}`)
      console.log(formatFindings(findings))
    }
    process.exit(code)
  } catch (err) {
    console.error(`crucible-validate: internal error: ${err?.stack ?? err}`)
    process.exit(2)
  }
}

// Only run as a CLI, never on import: tests import runChecks directly.
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  await main(process.argv)
}
