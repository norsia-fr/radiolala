import { describe, expect, it } from 'vitest'
import { defaultAppearance, MAX_PRESETS } from './appearance'
import { createInitialLibrary } from './initialLibrary'
import { createPlaylist, MAX_PLAYLISTS, radiosOf, type Library } from './library'
import {
  buildShareFile,
  describeReport,
  importShareFile,
  MAX_FILE_BYTES,
  readShareFile,
  shareFileName,
  type ShareFile,
} from './share'

const ALL = { appearance: true, palettes: true, styles: true }

function exported(library: Library) {
  const appearance = defaultAppearance()
  appearance.palettes.push({
    id: crypto.randomUUID(),
    name: 'Ma palette',
    colors: appearance.colors,
    radios: appearance.radios,
  })
  appearance.styles.push({ id: crypto.randomUUID(), name: 'Mon style', shape: appearance.shape })
  appearance.shape.player.titleSize = 40
  return buildShareFile(appearance, { playlists: library.playlists, ...ALL }, 0)
}

describe('export', () => {
  it('sans identifiants ni volumes, relisible tel quel', () => {
    const library = createInitialLibrary()
    const first = radiosOf(library.playlists[0] ?? createPlaylist('x')).next().value?.radio
    if (first) first.volume = 0.4
    const file = exported(library)
    const text = JSON.stringify(file)
    expect(text).not.toMatch(/"id"|"volume"|"activePlaylistId"/)
    const read = readShareFile(text)
    expect(read).toEqual({ status: 'ok', file })
  })

  it('ne contient que ce qui est choisi', () => {
    const file = buildShareFile(defaultAppearance(), {
      playlists: [],
      appearance: false,
      palettes: true,
      styles: true,
    })
    expect(Object.keys(file).sort()).toEqual(['app', 'exportedAt', 'format'])
    expect(readShareFile(JSON.stringify(file))).toEqual({ status: 'incompatible' })
  })

  it('nom de fichier daté', () => {
    expect(shareFileName(new Date(2026, 11, 7))).toBe('radiolala-2026-12-07.json')
  })
})

describe('lecture stricte', () => {
  const valid = () => exported(createInitialLibrary()) as unknown as Record<string, unknown>

  it.each([
    ['du texte', 'pas du json'],
    ['un autre format', JSON.stringify({ ...valid(), format: 2 })],
    ['une autre appli', JSON.stringify({ ...valid(), app: 'autre' })],
    ['un champ inconnu', JSON.stringify({ ...valid(), extra: 1 })],
    ['un format v2', JSON.stringify({ playlists: [], theme: {} })],
    [
      'une adresse javascript:',
      JSON.stringify({
        ...valid(),
        playlists: [
          {
            name: 'P',
            items: [
              {
                kind: 'radio',
                name: 'R',
                streamUrl: 'javascript:alert(1)',
                tags: [],
                languages: [],
                color: '#000000',
              },
            ],
          },
        ],
      }),
    ],
  ])('refuse %s', (_, text) => {
    expect(readShareFile(text)).toEqual({ status: 'incompatible' })
  })

  it('refuse un fichier trop gros', () => {
    expect(readShareFile(' '.repeat(MAX_FILE_BYTES + 1))).toEqual({ status: 'too-big' })
  })
})

describe('import', () => {
  it('ajoute de nouvelles playlists (nouveaux identifiants, noms libres), sans fusion', () => {
    const source = createInitialLibrary()
    const file = exported(source)
    const target = createInitialLibrary()
    const before = target.playlists.length
    const appearance = defaultAppearance()
    appearance.shape.player.buttonsAtBottom = true
    const report = importShareFile(file, { playlists: [0], ...ALL }, target, appearance)

    expect(target.playlists).toHaveLength(before + 1)
    const added = target.playlists.at(-1)
    expect(added?.name).toBe(`${source.playlists[0]?.name ?? ''} (2)`)
    expect(added?.id).not.toBe(source.playlists[0]?.id)
    expect(appearance.shape.player.titleSize).toBe(40)
    expect(appearance.shape.player.buttonsAtBottom).toBe(true)
    expect(report).toEqual({
      playlists: 1,
      playlistsSkipped: 0,
      appearance: true,
      palettes: 1,
      styles: 1,
    })
    expect(describeReport(report)).toBe('Importé : 1 playlist, l’apparence, 1 palette et 1 style.')

    const again = importShareFile(
      file,
      { playlists: [], appearance: false, palettes: true, styles: true },
      target,
      appearance,
    )
    expect(again.palettes + again.styles).toBe(0)
    expect(describeReport(again)).toBe('Rien de nouveau à importer : tout était déjà là.')
  })

  it('respecte les limites', () => {
    const file: ShareFile = exported(createInitialLibrary())
    const target = createInitialLibrary()
    while (target.playlists.length < MAX_PLAYLISTS) target.playlists.push(createPlaylist('x'))
    const appearance = defaultAppearance()
    for (let i = 0; i < MAX_PRESETS; i++) {
      appearance.palettes.push({
        id: crypto.randomUUID(),
        name: `p${String(i)}`,
        colors: appearance.colors,
        radios: appearance.radios,
      })
    }
    const report = importShareFile(
      file,
      { playlists: [0], appearance: false, palettes: true, styles: false },
      target,
      appearance,
    )
    expect(report.playlists).toBe(0)
    expect(report.playlistsSkipped).toBe(1)
    expect(appearance.palettes).toHaveLength(MAX_PRESETS)
    expect(describeReport(report)).toBe('Rien d’importé : 100 playlists au plus.')
    expect(describeReport({ ...report, appearance: true })).toBe(
      'Importé : l’apparence (1 playlist laissée de côté : 100 au plus).',
    )
  })
})
