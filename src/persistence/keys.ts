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
  version: 1,
  schema: SettingsSchema,
}

export const HISTORY: PersistedSpec<typeof HistorySchema> = {
  key: 'history',
  version: 1,
  schema: HistorySchema,
}
