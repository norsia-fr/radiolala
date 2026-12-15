import { AppearanceSchema } from '@/domain/appearance'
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
  version: 2,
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
  },
}
