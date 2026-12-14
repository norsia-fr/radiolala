import { defineStore } from 'pinia'
import { defaultSettings } from '@/domain/settings'
import { SETTINGS } from '@/persistence/keys'
import { usePersisted } from './persisted'

export const useSettingsStore = defineStore('settings', () => {
  const settings = usePersisted(SETTINGS, 'Réglages', defaultSettings)
  return { settings }
})
