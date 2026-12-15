#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { loadShards } from './lib/shards.mjs'
import { loadTasks } from './lib/plan.mjs'
import { loadManifest } from './lib/assets.mjs'

export function buildTraceability(gameDir, phase) {
  const { shards } = loadShards(gameDir)
  const { entries } = loadManifest(gameDir)
  const tasks = phase === 'plan' ? loadTasks(gameDir).tasks : new Map()

  // shardId -> tasks citing it
  const byShard = new Map([...shards.keys()].map((id) => [id, []]))
  for (const task of [...tasks.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const ref of task.data.design_refs ?? []) {
      const shardId = path.basename(String(ref).split('#')[0], '.md')
      if (byShard.has(shardId)) byShard.get(shardId).push(task)
    }
  }

  const assetsByShard = new Map()
  for (const entry of entries) {
    const shardId = path.basename(String(entry.design_ref ?? '').split('#')[0], '.md')
    if (!assetsByShard.has(shardId)) assetsByShard.set(shardId, [])
    assetsByShard.get(shardId).push(entry)
  }

  const pillars = new Set()
  for (const shard of shards.values()) for (const p of shard.data.pillars ?? []) pillars.add(String(p))

  const out = ['# Traceability', '', `phase: ${phase}`, '']

  for (const pillar of [...pillars].sort()) {
    out.push(`## ${pillar}`, '')
    const owned = [...shards.values()].filter((s) => (s.data.pillars ?? []).map(String).includes(pillar))
    for (const shard of owned) {
      const scope = shard.data.out_of_scope === true ? ' (out of scope)' : ''
      out.push(`- ${shard.relPath}${scope}`)
      for (const file of shard.data.data_files ?? []) out.push(`    - data: ${file}`)
      for (const asset of assetsByShard.get(shard.id) ?? []) out.push(`    - asset: ${asset.id}`)
      if (phase === 'plan') {
        const owning = byShard.get(shard.id) ?? []
        if (owning.length === 0 && shard.data.out_of_scope !== true) {
          out.push('    - NO TASKS: coverage gap')
        }
        for (const task of owning) out.push(`    - ${task.id} ${task.data.title} [${task.data.milestone}]`)
      }
    }
    out.push('')
  }

  const orphans = [...shards.values()].filter((s) => (s.data.pillars ?? []).length === 0)
  if (orphans.length > 0) {
    out.push('## Shards with no pillar', '')
    for (const shard of orphans) out.push(`- ${shard.relPath}: NO PILLAR`)
    out.push('')
  }

  return out.join('\n')
}

function main(argv) {
  const args = argv.slice(2)
  // First non-flag token, not args[0]: `--phase design <dir>` is at least as natural a
  // word order as `<dir> --phase design`, and positional-only parsing turns the former
  // into the misleading error `gameDir not found: --phase`. These are surfaces a human
  // types by hand, so they tolerate either order.
  const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--phase')
  const gameDir = positional[0]
  const phaseIndex = args.indexOf('--phase')
  const phase = phaseIndex === -1 ? 'design' : args[phaseIndex + 1]
  if (!gameDir || !['design', 'plan'].includes(phase)) {
    console.log('usage: node traceability.mjs <gameDir> --phase <design|plan>')
    process.exit(2)
  }
  // Same reasoning as validate.mjs: a crash must never be reportable at exit 1,
  // which the pipeline reads as "proceed." Exit 2 is the only code that always
  // means "do not proceed."
  try {
    const outDir = path.join(gameDir, '.crucible')
    fs.mkdirSync(outDir, { recursive: true })
    const outPath = path.join(outDir, 'traceability.md')
    fs.writeFileSync(outPath, `${buildTraceability(gameDir, phase)}\n`)
    console.log(`wrote ${outPath}`)
  } catch (err) {
    console.error(`crucible-traceability: internal error: ${err?.stack ?? err}`)
    process.exit(2)
  }
}

if (import.meta.filename === process.argv[1]) {
  main(process.argv)
}
