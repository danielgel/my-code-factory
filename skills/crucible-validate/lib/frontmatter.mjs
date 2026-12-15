// Minimal YAML-subset parser: flat scalars, inline arrays, ints, bools.
// Deliberately not a YAML implementation: the frontmatter contract is flat by design,
// and a real YAML dep would violate the zero-dependency constraint.

function parseScalar(raw) {
  const v = raw.trim()
  if (v === '') return ''
  if (v === 'true') return true
  if (v === 'false') return false
  if (v === 'null') return null
  if (/^-?\d+$/.test(v)) return Number(v)
  if (/^-?\d+\.\d+$/.test(v)) return Number(v)
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim()
    if (inner === '') return []
    return inner.split(',').map((s) => parseScalar(s))
  }
  if (
    (v.startsWith('"') && v.endsWith('"') && v.length > 1) ||
    (v.startsWith("'") && v.endsWith("'") && v.length > 1)
  ) {
    return v.slice(1, -1)
  }
  return v
}

export function parseFrontmatter(text) {
  const lines = text.split('\n')
  if (lines[0]?.trim() !== '---') {
    return { ok: false, data: {}, body: text, bodyOffset: 0, error: 'no frontmatter block' }
  }
  let end = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      end = i
      break
    }
  }
  if (end === -1) {
    return { ok: false, data: {}, body: text, bodyOffset: 0, error: 'unterminated frontmatter block' }
  }
  const data = {}
  for (let i = 1; i < end; i++) {
    const line = lines[i]
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue
    const colon = line.indexOf(':')
    if (colon === -1) {
      return { ok: false, data, body: '', bodyOffset: 0, error: `malformed line ${i + 1}: ${line}` }
    }
    data[line.slice(0, colon).trim()] = parseScalar(line.slice(colon + 1))
  }
  return {
    ok: true,
    data,
    body: lines.slice(end + 1).join('\n'),
    bodyOffset: end + 1,
    error: null,
  }
}
