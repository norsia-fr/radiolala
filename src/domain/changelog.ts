import { parseSections, type Block } from './markdown'

export interface Release {
  version: string
  /** « Version 3.0.0 — décembre 2026 » */
  title: string
  blocks: Block[]
}

/** sections « ### Version x.y.z — date » */
export function parseChangelog(markdown: string): Release[] {
  return parseSections(markdown, 3).flatMap(({ title, blocks }) => {
    const version = /^Version (\d+(?:\.\d+)*)\b/.exec(title)?.[1]
    return version ? [{ version, title, blocks }] : []
  })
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

/** nouveautés à présenter : versions parues depuis la dernière vue, jusqu'à la version actuelle */
export function releasesSince(releases: readonly Release[], lastSeen: string, current: string) {
  return releases.filter(
    (r) => compareVersions(r.version, lastSeen) > 0 && compareVersions(r.version, current) <= 0,
  )
}
