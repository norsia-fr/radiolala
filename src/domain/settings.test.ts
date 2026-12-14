import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { SettingsSchema, defaultSettings } from './settings'

describe('réglages', () => {
  it('les valeurs par défaut sont valides', () => {
    expect(v.safeParse(SettingsSchema, defaultSettings()).issues).toBeUndefined()
  })

  it('les préréglages du minuteur sont triés et dédoublonnés', () => {
    const settings = defaultSettings()
    settings.sleepTimer.presets = [60, 5, 60, 15]
    expect(v.parse(SettingsSchema, settings).sleepTimer.presets).toEqual([5, 15, 60])
  })

  it.each([
    ['volume en texte (format v2)', { volume: '0.7' }],
    ['volume hors limites', { volume: 1.5 }],
    ['durée hors limites', { sleepTimer: { minutes: 0, fadeSeconds: 5, presets: [] } }],
    ['champ inconnu', { radioVolumes: {} }],
  ])('refuse : %s', (_label, patch) => {
    expect(v.is(SettingsSchema, { ...defaultSettings(), ...patch })).toBe(false)
  })
})
