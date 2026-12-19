import { AppearanceSchema, defaultRadios } from '@/domain/appearance'
import { newId } from '@/domain/common'
import { HistorySchema } from '@/domain/history'
import { LibrarySchema } from '@/domain/library'
import { SettingsSchema } from '@/domain/settings'
import type { PersistedSpec } from './storage'

export const LIBRARY: PersistedSpec<typeof LibrarySchema> = {
  key: 'library',
  version: 1,
  schema: LibrarySchema,
}

export const SETTINGS: PersistedSpec<typeof SettingsSchema> = {
  key: 'settings',
  version: 2,
  schema: SettingsSchema,
  migrations: {
    // v2 : durées de fondu prédéfinies
    1: (data) => {
      const settings = data as { sleepTimer?: Record<string, unknown> }
      if (settings.sleepTimer) settings.sleepTimer.fadePresets = [0, 5, 10, 30]
      return settings
    },
  },
}

export const HISTORY: PersistedSpec<typeof HistorySchema> = {
  key: 'history',
  version: 2,
  schema: HistorySchema,
  migrations: {
    // v2 : temps d'écoute cumulé
    1: (data) =>
      Array.isArray(data)
        ? data.map((entry: unknown) => ({ ...(entry as object), listenedSeconds: 0 }))
        : data,
  },
}

export const APPEARANCE: PersistedSpec<typeof AppearanceSchema> = {
  key: 'appearance',
  version: 8,
  schema: AppearanceSchema,
  migrations: {
    // v2 : le dégradé a un sens (oui → vers le bas)
    1: (data) => {
      const shape = (data as { shape?: Record<string, { gradient?: unknown } | undefined> }).shape
      for (const zone of [shape?.player, shape?.list]) {
        if (zone && typeof zone.gradient === 'boolean') {
          zone.gradient = zone.gradient ? 'down' : 'none'
        }
      }
      return data
    },
    // v3 : thèmes et palettes de radios remplacés par des palettes complètes et des styles ;
    // un thème personnel devient une palette et un style
    2: (data) => {
      const old = data as {
        colors?: unknown
        themes?: { id: string; name: string; colors: unknown; shape: unknown; palette: unknown }[]
        palettes?: { id: string; name: string; colors: unknown }[]
      }
      const { themes = [], palettes = [], ...rest } = old
      return {
        ...rest,
        palettes: [
          ...themes.map((t) => ({ id: t.id, name: t.name, colors: t.colors, radios: t.palette })),
          ...palettes.map((p) => ({
            id: p.id,
            name: p.name,
            colors: old.colors,
            radios: p.colors,
          })),
        ],
        styles: themes.map((t) => ({ id: newId(), name: t.name, shape: t.shape })),
      }
    },
    // v4 : couleurs de radios et ordre de la palette en cours
    3: (data) => ({ ...(data as object), radios: defaultRadios(), radioOrder: 'forward' }),
    // v5 : position du « i », pleine largeur, interlettrage, gras propre aux dossiers
    4: (data) => {
      const old = data as { shape?: unknown; styles?: { shape?: unknown }[] }
      const upgrade = (shape: unknown) => {
        const s = shape as {
          list?: Record<string, unknown>
          names?: Record<string, unknown>
        } | null
        if (s?.list) Object.assign(s.list, { info: 'left', fullWidth: false })
        if (s?.names) Object.assign(s.names, { letterSpacing: 0, folderBold: s.names.bold })
      }
      upgrade(old.shape)
      for (const style of old.styles ?? []) upgrade(style.shape)
      return data
    },
    // v6 : espace réglable sous le titre du player
    5: (data) => {
      const old = data as { shape?: unknown; styles?: { shape?: unknown }[] }
      for (const shape of [old.shape, ...(old.styles ?? []).map((style) => style.shape)]) {
        const player = (shape as { player?: Record<string, unknown> } | null)?.player
        if (player) player.titleGap = 15
      }
      return data
    },
    // v7 : les niveaux deviennent des valeurs (curseurs), mêmes rendus qu'avant
    6: (data) => {
      const old = data as { shape?: unknown; styles?: { shape?: unknown }[] }
      for (const shape of [old.shape, ...(old.styles ?? []).map((style) => style.shape)]) {
        if (shape) levelsToValues(shape)
      }
      return data
    },
    // v8 : espace réglable au-dessus du titre du player
    7: (data) => {
      const old = data as { shape?: unknown; styles?: { shape?: unknown }[] }
      for (const shape of [old.shape, ...(old.styles ?? []).map((style) => style.shape)]) {
        const player = (shape as { player?: Record<string, unknown> } | null)?.player
        if (player) player.titleGapAbove = 8
      }
      return data
    },
  },
}

type LevelShape = {
  player?: Record<string, unknown>
  list?: Record<string, unknown>
  names?: Record<string, unknown>
}

function levelsToValues({ player, list, names }: LevelShape) {
  const at = (values: number[], level: unknown, base = 1) =>
    values[Number(level) - base] ?? values[0]
  if (player) {
    player.titleSize = at([18, 22, 29, 35, 43], player.titleSize)
    player.buttonHeight = at([40, 48, 60], player.buttonHeight)
    player.radius = player.rounded ? 16 : 0
    delete player.rounded
  }
  if (list) {
    list.rowHeight = at([35, 45, 58], list.rowHeight)
    list.gap = at([0, 5, 10, 16], list.gap, 0)
    list.radius = list.rounded ? 8 : 0
    delete list.rounded
  }
  if (names) {
    names.size = at([15, 17, 18, 21, 24], names.size)
    names.letterSpacing = at([0, 4, 8, 14], names.letterSpacing, 0)
  }
}
