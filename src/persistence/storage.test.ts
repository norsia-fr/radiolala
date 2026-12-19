import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultAppearance } from '@/domain/appearance'
import { createInitialLibrary } from '@/domain/initialLibrary'
import { defaultSettings } from '@/domain/settings'
import { APPEARANCE, HISTORY, LIBRARY, SETTINGS } from './keys'
import { createWriter, load, save, storageKey, type PersistedSpec } from './storage'

const Counter = v.strictObject({ count: v.number() })

beforeEach(() => {
  localStorage.clear()
})

describe('load / save', () => {
  it('relit ce qui a été écrit, sous une clé préfixée', () => {
    const library = createInitialLibrary()
    expect(save(LIBRARY, library)).toBe('ok')
    expect(localStorage.getItem('radiolala:library')).not.toBeNull()
    expect(load(LIBRARY)).toEqual({ status: 'ok', value: library })
  })

  it('signale une donnée absente', () => {
    expect(load(SETTINGS)).toEqual({ status: 'absent' })
  })

  it.each([
    ['JSON illisible', '{pas du json', 'json'],
    ['format v2 (sans enveloppe)', '{"volume":"0.7"}', 'schema'],
    ['version future', '{"version":99,"data":{}}', 'version'],
    ['données invalides', '{"version":1,"data":{"volume":"fort"}}', 'schema'],
  ])('refuse : %s, en gardant une copie', (_label, raw, reason) => {
    localStorage.setItem(storageKey(SETTINGS.key), raw)
    expect(load(SETTINGS)).toEqual({
      status: 'rejected',
      reason,
      backupKey: 'radiolala:settings:rejete',
    })
    expect(localStorage.getItem('radiolala:settings:rejete')).toBe(raw)
  })

  it('historique v1 : temps d’écoute à zéro', () => {
    const radio = {
      name: 'R',
      streamUrl: 'https://exemple.fr/r.mp3',
      tags: [],
      languages: [],
      color: '#000000',
    }
    localStorage.setItem(
      'radiolala:history',
      JSON.stringify({ version: 1, data: [{ radio, playedAt: 5 }] }),
    )
    expect(load(HISTORY)).toEqual({
      status: 'ok',
      value: [{ radio, playedAt: 5, listenedSeconds: 0 }],
    })
  })

  it('réglages v1 : ajoute les durées de fondu prédéfinies', () => {
    const { fadePresets, ...sleepTimer } = defaultSettings().sleepTimer
    localStorage.setItem(
      'radiolala:settings',
      JSON.stringify({ version: 1, data: { ...defaultSettings(), sleepTimer } }),
    )
    const result = load(SETTINGS)
    expect(result.status === 'ok' && result.value.sleepTimer.fadePresets).toEqual(fadePresets)
  })

  it('apparence v1 : le dégradé oui/non devient un sens', () => {
    const v1 = defaultAppearance() as unknown as {
      shape: { player: { gradient: unknown }; list: { gradient: unknown } }
    }
    v1.shape.player.gradient = true
    v1.shape.list.gradient = false
    localStorage.setItem(storageKey('appearance'), JSON.stringify({ version: 1, data: v1 }))
    const result = load(APPEARANCE)
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.shape.player.gradient).toBe('down')
    expect(result.value.shape.list.gradient).toBe('none')
  })

  it('apparence v2 : un thème devient une palette et un style', () => {
    const shape = defaultAppearance().shape
    const v2 = {
      colors: defaultAppearance().colors,
      shape,
      themes: [
        {
          id: '7b6aca3d-dfa3-47dd-9f57-820b04c3f339',
          name: 'Le mien',
          colors: defaultAppearance().colors,
          shape,
          palette: ['#111111', '#222222', '#333333', '#444444', '#555555'],
        },
      ],
      palettes: [
        {
          id: '5b9ceedf-eb85-11e9-a96c-52543be04c81',
          name: 'Radios',
          colors: ['#aaaaaa', '#bbbbbb', '#cccccc', '#dddddd', '#eeeeee'],
        },
      ],
    }
    localStorage.setItem(storageKey('appearance'), JSON.stringify({ version: 2, data: v2 }))
    const result = load(APPEARANCE)
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.palettes.map((p) => [p.name, p.radios[0]])).toEqual([
      ['Le mien', '#111111'],
      ['Radios', '#aaaaaa'],
    ])
    expect(result.value.styles.map((s) => s.name)).toEqual(['Le mien'])
  })

  it('apparence v4 : « i » à gauche, largeur normale, gras des dossiers repris, espace du titre', () => {
    const v4 = defaultAppearance() as unknown as {
      shape: {
        player: Record<string, unknown>
        list: Record<string, unknown>
        names: Record<string, unknown>
      }
      styles: unknown[]
    }
    const strip = (shape: typeof v4.shape, bold: boolean) => {
      delete shape.player.titleGap
      delete shape.list.info
      delete shape.list.fullWidth
      delete shape.names.letterSpacing
      delete shape.names.folderBold
      shape.names.bold = bold
      return shape
    }
    strip(v4.shape, true)
    v4.styles = [
      {
        id: '7b6aca3d-dfa3-47dd-9f57-820b04c3f339',
        name: 'Fin',
        shape: strip(structuredClone(defaultAppearance().shape), false),
      },
    ]
    localStorage.setItem(storageKey('appearance'), JSON.stringify({ version: 4, data: v4 }))
    const result = load(APPEARANCE)
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.shape.list).toMatchObject({ info: 'left', fullWidth: false })
    expect(result.value.shape.names).toMatchObject({ letterSpacing: 0, folderBold: true })
    expect(result.value.styles[0]?.shape.names).toMatchObject({ bold: false, folderBold: false })
    expect(result.value.styles[0]?.shape.player.titleGap).toBe(15)
  })

  it('apparence v6 : les niveaux deviennent des valeurs, rendu inchangé', () => {
    const shape = {
      player: {
        font: 'Orbitron',
        titleSize: 5,
        titleBold: true,
        rounded: true,
        gradient: 'none',
        buttonsAtBottom: false,
        buttonHeight: 1,
        titleGap: 15,
      },
      list: {
        rounded: false,
        gradient: 'none',
        gap: 3,
        rowHeight: 3,
        centered: false,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'SourceSans',
        size: 1,
        letterSpacing: 2,
        bold: true,
        folderBold: true,
        shadow: false,
      },
    }
    const v6 = {
      ...defaultAppearance(),
      shape,
      styles: [{ id: '7b6aca3d-dfa3-47dd-9f57-820b04c3f339', name: 'Le mien', shape }],
    }
    localStorage.setItem(storageKey('appearance'), JSON.stringify({ version: 6, data: v6 }))
    const result = load(APPEARANCE)
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    const expected = {
      player: { titleSize: 43, buttonHeight: 40, radius: 16, titleGapAbove: 8 },
      list: { gap: 16, rowHeight: 58, radius: 0 },
      names: { size: 15, letterSpacing: 8 },
    }
    expect(result.value.shape).toMatchObject(expected)
    expect(result.value.styles[0]?.shape).toMatchObject(expected)
  })

  it('applique les migrations dans l’ordre', () => {
    const spec: PersistedSpec<typeof Counter> = {
      key: 'compteur',
      version: 3,
      schema: Counter,
      migrations: {
        1: (data) => ({ total: (data as { n: number }).n }),
        2: (data) => ({ count: (data as { total: number }).total * 10 }),
      },
    }
    localStorage.setItem('radiolala:compteur', '{"version":1,"data":{"n":4}}')
    expect(load(spec)).toEqual({ status: 'ok', value: { count: 40 } })
  })

  it('refuse une ancienne version sans migration', () => {
    const spec: PersistedSpec<typeof Counter> = { key: 'compteur', version: 2, schema: Counter }
    localStorage.setItem('radiolala:compteur', '{"version":1,"data":{"count":1}}')
    expect(load(spec)).toMatchObject({ status: 'rejected', reason: 'version' })
  })

  it('signale un stockage plein', () => {
    const full = {
      setItem: () => {
        throw new DOMException('plein', 'QuotaExceededError')
      },
    } as unknown as Storage
    expect(save(SETTINGS, defaultSettings(), full)).toBe('quota')
  })
})

describe('createWriter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('regroupe les écritures rapprochées', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const writer = createWriter(SETTINGS, { delay: 400 })
    const settings = defaultSettings()
    for (const volume of [0.1, 0.2, 0.3]) writer.schedule({ ...settings, volume })
    expect(setItem).not.toHaveBeenCalled()
    vi.advanceTimersByTime(400)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(load(SETTINGS)).toMatchObject({ status: 'ok', value: { volume: 0.3 } })
    setItem.mockRestore()
  })

  it('écrit immédiatement sur flush, une seule fois', () => {
    const writer = createWriter(SETTINGS)
    writer.schedule({ ...defaultSettings(), volume: 0.5 })
    writer.flush()
    expect(load(SETTINGS)).toMatchObject({ status: 'ok', value: { volume: 0.5 } })
    localStorage.clear()
    vi.runAllTimers()
    expect(load(SETTINGS)).toEqual({ status: 'absent' })
  })

  it('remonte les erreurs d’écriture', () => {
    const onError = vi.fn()
    const full = {
      setItem: () => {
        throw new DOMException('plein', 'QuotaExceededError')
      },
    } as unknown as Storage
    const writer = createWriter(SETTINGS, { storage: full, onError })
    writer.schedule(defaultSettings())
    writer.flush()
    expect(onError).toHaveBeenCalledWith('quota')
  })
})

describe('clearAll', () => {
  // clearAll bloque les écritures du module : chaque test prend un module neuf
  const fresh = async () => {
    vi.resetModules()
    return import('./storage')
  }

  it('n’efface que les données de Radiolala (origine partagée)', async () => {
    const storage = await fresh()
    localStorage.setItem('radiolala:library', 'x')
    localStorage.setItem('radiolala:settings:rejete', 'x')
    localStorage.setItem('options', 'autre projet')
    localStorage.setItem('galinf:prefs', 'autre projet')
    storage.clearAll()
    expect(Object.keys(localStorage).sort()).toEqual(['galinf:prefs', 'options'])
  })

  it('puis plus aucune écriture, même différée', async () => {
    const storage = await fresh()
    const writer = storage.createWriter(LIBRARY)
    writer.schedule(createInitialLibrary())
    storage.clearAll()
    writer.flush()
    expect(storage.save(LIBRARY, createInitialLibrary())).toBe('ok')
    expect(localStorage.length).toBe(0)
  })
})
