import fs from 'node:fs'
import path from 'node:path'
import { finding } from './report.mjs'

const TYPE_OF = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v)

export function loadSchemas(gameDir) {
  const dir = path.join(gameDir, 'data', 'schema')
  const schemas = new Map()
  const findings = []
  if (!fs.existsSync(dir)) return { schemas, findings }
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.schema.json')).sort()) {
    const rel = `data/schema/${file}`
    let schema
    try {
      schema = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
    } catch (err) {
      findings.push(finding({ severity: 'blocking', check: 'data', file: rel, message: `invalid JSON: ${err.message}` }))
      continue
    }
    const governs = schema.$governs ?? `data/${file.replace(/\.schema\.json$/, '.json')}`
    schemas.set(governs, schema)
  }
  return { schemas, findings }
}

// Deliberately small: type, required, properties, items. Enough to catch the mistakes
// agents actually make (missing key, wrong primitive type) without reimplementing
// JSON Schema. Anything richer belongs to ajv.
export function checkAgainstSubset(value, schema, relPath, pointer) {
  const findings = []
  const at = pointer === '' ? '<root>' : pointer
  if (schema.type && TYPE_OF(value) !== schema.type) {
    findings.push(
      finding({
        severity: 'blocking',
        check: 'data',
        file: relPath,
        message: `${at}: expected ${schema.type}, got ${TYPE_OF(value)}`,
      }),
    )
    return findings
  }
  if (schema.type === 'object') {
    for (const key of schema.required ?? []) {
      if (!(key in (value ?? {}))) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'data',
            file: relPath,
            message: `${at}: missing required property: ${key}`,
          }),
        )
      }
    }
    for (const [key, sub] of Object.entries(schema.properties ?? {})) {
      if (value != null && key in value) {
        const next = pointer === '' ? key : `${pointer}.${key}`
        findings.push(...checkAgainstSubset(value[key], sub, relPath, next))
      }
    }
  }
  if (schema.type === 'array' && schema.items && Array.isArray(value)) {
    value.forEach((item, i) => {
      findings.push(...checkAgainstSubset(item, schema.items, relPath, `${pointer}[${i}]`))
    })
  }
  return findings
}

async function defaultValidatorFactory() {
  try {
    const mod = await import('ajv')
    const Ajv = mod.default ?? mod.Ajv
    return new Ajv({ allErrors: true, strict: false })
  } catch {
    return null
  }
}

export async function checkData(gameDir, index, opts = {}) {
  const validatorFactory = opts.validatorFactory ?? defaultValidatorFactory
  const { schemas, findings } = loadSchemas(gameDir)
  const ajv = await validatorFactory()

  for (const [governed, schema] of schemas) {
    if (!index.has(governed)) {
      findings.push(
        finding({
          severity: 'blocking',
          check: 'data',
          file: governed,
          message: `governed data file not found (schema declares $governs: ${governed})`,
        }),
      )
      continue
    }
    const value = index.get(governed)
    if (ajv) {
      const validate = ajv.compile(schema)
      if (!validate(value)) {
        for (const err of validate.errors ?? []) {
          findings.push(
            finding({
              severity: 'blocking',
              check: 'data',
              file: governed,
              message: `${err.instancePath || '<root>'} ${err.message}`,
            }),
          )
        }
      }
    } else {
      findings.push(...checkAgainstSubset(value, schema, governed, ''))
    }
  }
  return findings
}
