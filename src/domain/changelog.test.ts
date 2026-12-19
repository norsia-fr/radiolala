import { describe, expect, it } from 'vitest'
import changelog from '@/assets/nouveautes.md?raw'
import { compareVersions, parseChangelog, parseInline, releasesSince } from './changelog'

describe('changelog', () => {
  it('lit gras et code, sans rien interpréter d’autre', () => {
    expect(parseInline('**Gras** puis `code` et <b>texte</b>')).toEqual([
      { text: 'Gras', bold: true },
      { text: ' puis ' },
      { text: 'code', code: true },
      { text: ' et <b>texte</b>' },
    ])
  })

  it('découpe les versions du vrai fichier, la plus récente d’abord', () => {
    const releases = parseChangelog(changelog)
    expect(releases[0]?.version).toBe('3.0.0')
    expect(releases[0]?.title).toMatch(/^Version 3\.0\.0 — /)
    expect(releases.every((r) => r.entries.length > 0)).toBe(true)
    expect(releases.at(-1)?.entries).toEqual([
      { kind: 'text', parts: [{ text: 'Première sortie publique.' }] },
    ])
    expect(releases.flatMap((r) => r.entries).some((e) => e.kind === 'sub')).toBe(true)
    expect(releases.map((r) => r.version)).toContain('1.9')
  })

  it('compare les versions', () => {
    expect(compareVersions('3.0.0-dev', '3.0.0')).toBe(0)
    expect(compareVersions('2.0.10', '2.0.9')).toBe(1)
    expect(compareVersions('1.9', '1.9.1')).toBe(-1)
  })

  it('nouveautés depuis la dernière version vue', () => {
    const releases = parseChangelog(changelog)
    expect(releasesSince(releases, '2.0.0', '3.0.0').map((r) => r.version)).toEqual([
      '3.0.0',
      '2.0.2',
      '2.0.1',
    ])
    expect(releasesSince(releases, '3.0.0', '3.0.0-dev')).toEqual([])
  })
})
