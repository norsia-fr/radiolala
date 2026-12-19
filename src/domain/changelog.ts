/** un morceau de texte du changelog : gras (**…**) et code (`…`) seulement */
export interface Inline {
  text: string
  bold?: boolean
  code?: boolean
}

export interface Entry {
  parts: Inline[]
  /** puce, sous-puce, ou simple paragraphe */
  kind: 'item' | 'sub' | 'text'
}

export interface Release {
  version: string
  /** « Version 3.0.0 — décembre 2026 » */
  title: string
  entries: Entry[]
}

export function parseInline(line: string): Inline[] {
  const parts: Inline[] = []
  const pattern = /\*\*(.+?)\*\*|`(.+?)`/g
  let last = 0
  for (const match of line.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: line.slice(last, match.index) })
    if (match[1] !== undefined) parts.push({ text: match[1], bold: true })
    else parts.push({ text: match[2] ?? '', code: true })
    last = match.index + match[0].length
  }
  if (last < line.length) parts.push({ text: line.slice(last) })
  return parts
}

/** sections « ### Version x.y.z — date » et leur contenu ; ce qui précède est ignoré */
export function parseChangelog(markdown: string): Release[] {
  const releases: Release[] = []
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^### (Version (\d+(?:\.\d+)*)\b.*)$/.exec(line.trim())
    if (heading) {
      releases.push({ version: heading[2] ?? '', title: heading[1] ?? '', entries: [] })
      continue
    }
    const release = releases.at(-1)
    const text = line.trim()
    if (!release || !text || /^-{3,}$/.test(text)) continue
    const item = /^(\s*)- (.+)$/.exec(line)
    if (item) {
      const kind = (item[1] ?? '').length > 0 ? 'sub' : 'item'
      release.entries.push({ kind, parts: parseInline(item[2] ?? '') })
    } else {
      release.entries.push({ kind: 'text', parts: parseInline(text) })
    }
  }
  return releases
}

/** compare « 3.0.0 », « 1.9 », « 3.0.0-dev » (le suffixe est ignoré) */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => (v.split('-')[0] ?? '').split('.').map((n) => Number(n) || 0)
  const [x, y] = [parts(a), parts(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0)
    if (diff !== 0) return Math.sign(diff)
  }
  return 0
}

/** nouveautés à présenter : versions vues depuis la dernière fois, jusqu'à la version actuelle */
export function releasesSince(releases: readonly Release[], lastSeen: string, current: string) {
  return releases.filter(
    (r) => compareVersions(r.version, lastSeen) > 0 && compareVersions(r.version, current) <= 0,
  )
}
