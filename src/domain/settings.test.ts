import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import {
  SettingsSchema,
  defaultSettings,
  hasDefaultPreferences,
  withDefaultPreferences,
} from './settings'

describe('réglages', () => {
  it('les valeurs par défaut sont valides', () => {
    expect(v.safeParse(SettingsSchema, defaultSettings()).issues).toBeUndefined()
  })

  it('les préréglages du minuteur sont triés et dédoublonnés', () => {
    const settings = defaultSettings()
    settings.sleepTimer.presets = [60, 5, 60, 15]
    settings.sleepTimer.fadePresets = [10, 0, 10]
    const parsed = v.parse(SettingsSchema, settings).sleepTimer
    expect(parsed.presets).toEqual([5, 15, 60])
    expect(parsed.fadePresets).toEqual([0, 10])
  })

  it.each([
    ['volume en texte (format v2)', { volume: '0.7' }],
    ['volume hors limites', { volume: 1.5 }],
    [
      'durée hors limites',
      { sleepTimer: { minutes: 0, fadeSeconds: 5, presets: [], fadePresets: [] } },
    ],
    ['champ inconnu', { radioVolumes: {} }],
  ])('refuse : %s', (_label, patch) => {
    expect(v.is(SettingsSchema, { ...defaultSettings(), ...patch })).toBe(false)
  })

  it('remet les préférences par défaut sans toucher au volume ni à l’historique', () => {
    const settings = defaultSettings()
    settings.volume = 0.2
    settings.historyEnabled = false
    settings.lastSeenVersion = '3.0.0'
    expect(hasDefaultPreferences(settings)).toBe(true)
    settings.listHidden = true
    settings.sleepTimer.presets = [7]
    expect(hasDefaultPreferences(settings)).toBe(false)
    const reset = withDefaultPreferences(settings)
    expect(reset).toMatchObject({ volume: 0.2, historyEnabled: false, lastSeenVersion: '3.0.0' })
    expect(reset.listHidden).toBe(false)
    expect(reset.sleepTimer).toEqual(defaultSettings().sleepTimer)
    expect(hasDefaultPreferences(reset)).toBe(true)
  })
})
