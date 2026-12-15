export const SEVERITIES = ['blocking', 'warning']

export function finding({ severity, check, file, line = null, message }) {
  if (!SEVERITIES.includes(severity)) {
    throw new Error(`unknown severity: ${severity}`)
  }
  return { severity, check, file, line, message }
}

export function exitCodeFor(findings) {
  if (findings.some((f) => f.severity === 'blocking')) return 2
  if (findings.length > 0) return 1
  return 0
}

export function formatFindings(findings) {
  if (findings.length === 0) return 'crucible-validate: no findings.'
  const out = []
  for (const severity of SEVERITIES) {
    const group = findings.filter((f) => f.severity === severity)
    if (group.length === 0) continue
    out.push(`${severity.toUpperCase()} (${group.length})`)
    for (const f of group) {
      const loc = f.line == null ? f.file : `${f.file}:${f.line}`
      out.push(`  ${loc}  [${f.check}] ${f.message}`)
    }
    out.push('')
  }
  return out.join('\n').trimEnd()
}
