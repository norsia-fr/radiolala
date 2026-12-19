import { describe, expect, it } from 'vitest'
import changelog from '@/assets/nouveautes.md?raw'
import { compareVersions, parseChangelog, releasesSince } from './changelog'
import { parseInline, parseSections } from './markdown'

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
    expect(releases.every((r) => r.blocks.length > 0)).toBe(true)
    expect(releases.at(-1)?.blocks).toEqual([
      { kind: 'text', parts: [{ text: 'Première sortie publique.' }] },
    ])
    expect(releases.flatMap((r) => r.blocks).some((e) => e.kind === 'sub')).toBe(true)
    expect(releases.map((r) => r.version)).toContain('1.9')
  })

  it('sections, intertitres, puces et paragraphes', () => {
    expect(
      parseSections('# Titre\nignoré\n## A\n### Sous\n- un\n  - deux\nTexte\n## B', 2),
    ).toEqual([
      {
        title: 'A',
        blocks: [
          { kind: 'heading', text: 'Sous' },
          { kind: 'item', parts: [{ text: 'un' }] },
          { kind: 'sub', parts: [{ text: 'deux' }] },
          { kind: 'text', parts: [{ text: 'Texte' }] },
        ],
      },
      { title: 'B', blocks: [] },
    ])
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

describe('aide', () => {
  it('cinq rubriques, toutes remplies', async () => {
    const help = (await import('@/assets/aide.md?raw')).default
    const sections = parseSections(help, 2)
    expect(sections.map((s) => s.title)).toEqual([
      'Premiers pas',
      'Vos radios',
      'Apparence',
      'Vos données',
      'Questions fréquentes',
    ])
    expect(sections.every((s) => s.blocks.length > 2)).toBe(true)
  })
})
