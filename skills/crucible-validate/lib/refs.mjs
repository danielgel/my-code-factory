import fs from 'node:fs'
import path from 'node:path'
import { eachProseLine } from './shards.mjs'
import { finding } from './report.mjs'

const DOC_REF = /\b(design\/\d\d-[a-z0-9-]+\.md)#([a-z0-9][a-z0-9-]*)/g
const DATA_REF = /\b(data\/[a-z0-9_-]+\.json)#([A-Za-z0-9_][A-Za-z0-9_.]*)/g

function extract(body, pattern, build) {
  const out = []
  for (const { line, text } of eachProseLine(body)) {
    pattern.lastIndex = 0
    let m
    while ((m = pattern.exec(text)) !== null) {
      out.push(build(m, line))
    }
  }
  return out
}

export function extractDocRefs(body) {
  return extract(body, DOC_REF, (m, line) => ({ raw: m[0], file: m[1], anchor: m[2], line }))
}

export function extractDataRefs(body) {
  return extract(body, DATA_REF, (m, line) => ({ raw: m[0], file: m[1], jsonPath: m[2], line }))
}

export function getPath(obj, dotted) {
  let cur = obj
  for (const part of dotted.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = Array.isArray(cur) ? cur[Number(part)] : cur[part]
    if (cur === undefined) return undefined
  }
  return cur
}

export function loadDataIndex(gameDir) {
  const dataDir = path.join(gameDir, 'data')
  const index = new Map()
  const findings = []
  if (!fs.existsSync(dataDir)) return { index, findings }
  for (const file of fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort()) {
    const relPath = `data/${file}`
    try {
      index.set(relPath, JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')))
    } catch (err) {
      findings.push(
        finding({ severity: 'blocking', check: 'data', file: relPath, message: `invalid JSON: ${err.message}` }),
      )
    }
  }
  return { index, findings }
}

export function checkRefs(shards, index) {
  const findings = []
  for (const shard of shards.values()) {
    const at = (line) => shard.bodyOffset + line
    for (const ref of extractDocRefs(shard.body)) {
      const targetId = path.basename(ref.file, '.md')
      const target = shards.get(targetId)
      if (!target) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'refs',
            file: shard.relPath,
            line: at(ref.line),
            message: `ref target not found: ${ref.file}`,
          }),
        )
        continue
      }
      if (!target.slugs.has(ref.anchor)) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'refs',
            file: shard.relPath,
            line: at(ref.line),
            message: `dangling anchor: ${ref.file}#${ref.anchor}`,
          }),
        )
      }
    }
    for (const ref of extractDataRefs(shard.body)) {
      if (!index.has(ref.file)) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'refs',
            file: shard.relPath,
            line: at(ref.line),
            message: `data file not found: ${ref.file}`,
          }),
        )
        continue
      }
      if (getPath(index.get(ref.file), ref.jsonPath) === undefined) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'refs',
            file: shard.relPath,
            line: at(ref.line),
            message: `dangling data path: ${ref.file}#${ref.jsonPath}`,
          }),
        )
      }
    }
  }
  return findings
}
