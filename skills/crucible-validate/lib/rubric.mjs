import { finding } from './report.mjs'

export const REQUIRED_HEADINGS = ['worked-example', 'anti-goals', 'tuning-knobs', 'open-questions']

export function checkRubric(shards) {
  const findings = []
  for (const shard of shards.values()) {
    for (const required of REQUIRED_HEADINGS) {
      if (!shard.slugs.has(required)) {
        findings.push(
          finding({
            severity: 'blocking',
            check: 'rubric',
            file: shard.relPath,
            message: `missing required rubric heading: ${required}`,
          }),
        )
      }
    }
  }
  return findings
}
