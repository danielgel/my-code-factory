import fs from 'node:fs'
import path from 'node:path'
import { parseFrontmatter } from './frontmatter.mjs'
import { findCycles, findUnknownDeps } from './graph.mjs'
import { getPath } from './refs.mjs'
import { checkAssetsPlan } from './assets.mjs'
import { finding } from './report.mjs'

export const REQUIRED_TASK_KEYS = [
  'id', 'title', 'milestone', 'size', 'depends_on', 'design_refs', 'data_contracts', 'assets',
]
export const VALID_SIZES = ['S', 'M', 'L']
export const MAX_SHARD_REFS = 3

export function loadTasks(gameDir) {
  const dir = path.join(gameDir, 'plan', 'tasks')
  const tasks = new Map()
  const findings = []
  if (!fs.existsSync(dir)) {
    findings.push(finding({ severity: 'blocking', check: 'layout', file: 'plan/tasks/', message: 'plan/tasks/ not found' }))
    return { tasks, findings }
  }
  for (const file of fs.readdirSync(dir).filter((f) => /^T-\d{4}-[a-z0-9-]+\.md$/.test(f)).sort()) {
    const relPath = `plan/tasks/${file}`
    const parsed = parseFrontmatter(fs.readFileSync(path.join(dir, file), 'utf8'))
    if (!parsed.ok) {
      findings.push(finding({ severity: 'blocking', check: 'frontmatter', file: relPath, message: parsed.error }))
      continue
    }
    const expectedId = file.slice(0, 6)
    if (parsed.data.id !== expectedId) {
      findings.push(
        finding({
          severity: 'blocking',
          check: 'frontmatter',
          file: relPath,
          message: `id "${parsed.data.id}" does not match filename prefix "${expectedId}"`,
        }),
      )
    }
    tasks.set(expectedId, { id: expectedId, path: path.join(dir, file), relPath, data: parsed.data, body: parsed.body })
  }
  return { tasks, findings }
}

export function checkPlan(gameDir, { tasks, shards, index, entries }) {
  const findings = []
  const citedShards = new Set()

  for (const task of tasks.values()) {
    const blocking = (message) => finding({ severity: 'blocking', check: 'plan', file: task.relPath, message })

    for (const key of REQUIRED_TASK_KEYS) {
      if (!(key in task.data)) findings.push(blocking(`missing required key: ${key}`))
    }
    if (task.data.size !== undefined && !VALID_SIZES.includes(task.data.size)) {
      findings.push(blocking(`invalid size "${task.data.size}" (expected ${VALID_SIZES.join(' | ')})`))
    }

    const refs = Array.isArray(task.data.design_refs) ? task.data.design_refs : []
    if (refs.length === 0) {
      findings.push(blocking('cites no design_refs: a task with no design anchor means the plan invented scope'))
    }

    const shardIdsCited = new Set()
    for (const ref of refs) {
      const [file, anchor] = String(ref).split('#')
      if (file.startsWith('data/')) {
        if (!index.has(file) || (anchor && getPath(index.get(file), anchor) === undefined)) {
          findings.push(blocking(`dangling data design_ref: ${ref}`))
        }
        continue
      }
      const shardId = path.basename(file, '.md')
      const shard = shards.get(shardId)
      if (!shard) {
        findings.push(blocking(`design_ref target not found: ${file}`))
        continue
      }
      if (anchor && !shard.slugs.has(anchor)) {
        findings.push(blocking(`dangling design_ref anchor: ${ref}`))
        continue
      }
      shardIdsCited.add(shardId)
      citedShards.add(shardId)
    }

    if (shardIdsCited.size > MAX_SHARD_REFS) {
      findings.push(
        finding({
          severity: 'warning',
          check: 'plan',
          file: task.relPath,
          message: `cites ${shardIdsCited.size} shards (max ${MAX_SHARD_REFS}), likely too large for a single dev agent`,
        }),
      )
    }
  }

  const edges = new Map(
    [...tasks.values()].map((t) => [t.id, Array.isArray(t.data.depends_on) ? t.data.depends_on.map(String) : []]),
  )
  for (const { id, dep } of findUnknownDeps(edges)) {
    findings.push(
      finding({ severity: 'blocking', check: 'plan', file: tasks.get(id).relPath, message: `unknown dependency: ${dep}` }),
    )
  }
  for (const cycle of findCycles(edges)) {
    findings.push(
      finding({
        severity: 'blocking',
        check: 'plan',
        file: tasks.get(cycle[0]).relPath,
        message: `dependency cycle: ${cycle.join(' -> ')}`,
      }),
    )
  }

  for (const shard of shards.values()) {
    if (shard.data.out_of_scope === true) continue
    if (!citedShards.has(shard.id)) {
      findings.push(
        finding({
          severity: 'blocking',
          check: 'coverage',
          file: shard.relPath,
          message: `shard ${shard.id} is cited by no task: design with no plan coverage will not get built`,
        }),
      )
    }
  }

  findings.push(...checkAssetsPlan(entries, tasks))
  return findings
}
