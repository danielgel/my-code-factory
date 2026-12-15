import { eachProseLine } from './shards.mjs'
import { finding } from './report.mjs'

const UNITS = [
  'damage', 'hp', 'mp', 'dps', 'ms', 'seconds?', 'secs?', 'gold', 'xp', 'px',
  'hits?', 'points?', 'stamina', 'focus', 'mana', 'armou?r',
]
// The trailing \b applies ONLY to the word alternatives, never to `%`. A word
// boundary cannot follow `%` when the next character is a space, because both are
// non-word, so `(?:%|units)\b` fails to match "15% crit" while matching "15%crit",
// which is exactly backwards. Keep the boundary inside the alternation.
const NUMERAL = new RegExp(String.raw`\b\d+(?:\.\d+)?\s*(?:%|(?:${UNITS.join('|')})\b)`, 'gi')

// Anything matching one of these is a legitimate prose numeral, not a game value.
const ALLOW = [
  /\b\d{4}-\d{2}-\d{2}\b/,          // ISO dates
  // Version numbers, deliberately NOT `\bv?\d+\.\d+\b`: that form matches any bare
  // decimal, so a single allowlist entry would whole-line-suppress every decimal stat
  // value in the document ("lasts 2.5 seconds" would never be flagged). Require either
  // a `v` prefix or three components: both unambiguous, neither matches "2.5".
  /\bv\d+\.\d+(?:\.\d+)?\b|\b\d+\.\d+\.\d+\b/,
  /\b(?:section|stage|task|step|phase|milestone|shard|tier)\s+\d+/i,
  /\bP\d+\b/,                        // pillar IDs
  /\bM\d+\b/,                        // milestone IDs
  /\b[A-Z]-\d{2,}\b/,                // claim IDs
  /\bT-\d{4}\b/,                     // task IDs
  /\b\d\d-[a-z][a-z0-9-]*\b/,        // shard IDs
]

export function stripInlineCode(text) {
  return text.replace(/`[^`]*`/g, '')
}

export function findProseNumerals(body) {
  const out = []
  for (const { line, text } of eachProseLine(body)) {
    const trimmed = text.trim()
    if (trimmed.startsWith('|')) continue          // tables are tolerated
    if (trimmed.startsWith('#')) continue          // headings
    const scannable = stripInlineCode(text)
    if (ALLOW.some((re) => re.test(scannable))) continue
    NUMERAL.lastIndex = 0
    let m
    while ((m = NUMERAL.exec(scannable)) !== null) out.push({ line, match: m[0] })
  }
  return out
}

export function checkProse(shards) {
  const findings = []
  for (const shard of shards.values()) {
    for (const { line, match } of findProseNumerals(shard.body)) {
      findings.push(
        finding({
          severity: 'warning',
          check: 'prose',
          file: shard.relPath,
          line: shard.bodyOffset + line,
          message: `bare numeral in prose: "${match}": move the value to data/ and reference it`,
        }),
      )
    }
  }
  return findings
}
