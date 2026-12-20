import * as v from 'valibot'
import { IdSchema } from './common'

export const PRESETS_MAX = 12
export const MINUTES_RANGE = { min: 1, max: 180 } as const
export const FADE_RANGE = { min: 0, max: 60 } as const

const MinutesSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(MINUTES_RANGE.min),
  v.maxValue(MINUTES_RANGE.max),
)
const FadeSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(FADE_RANGE.min),
  v.maxValue(FADE_RANGE.max),
)
const presetsOf = <T extends typeof MinutesSchema | typeof FadeSchema>(item: T) =>
  v.pipe(
    v.array(item),
    v.maxLength(PRESETS_MAX),
    v.transform((presets) => [...new Set(presets)].sort((a, b) => a - b)),
  )

export const SettingsSchema = v.strictObject({
  volume: v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
  lastRadioId: v.nullable(IdSchema),
  listHidden: v.boolean(),
  historyEnabled: v.boolean(),
  sleepTimer: v.strictObject({
    minutes: MinutesSchema,
    fadeSeconds: FadeSchema,
    presets: presetsOf(MinutesSchema),
    fadePresets: presetsOf(FadeSchema),
  }),
  lastSeenVersion: v.nullable(v.pipe(v.string(), v.maxLength(30))),
})
export type Settings = v.InferOutput<typeof SettingsSchema>

export function defaultSettings(): Settings {
  return {
    volume: 0.7,
    lastRadioId: null,
    listHidden: false,
    historyEnabled: true,
    sleepTimer: {
      minutes: 30,
      fadeSeconds: 5,
      presets: [5, 15, 30, 60, 120],
      fadePresets: [0, 5, 10, 30],
    },
    lastSeenVersion: null,
  }
}

/** réglages remis par défaut ; restent le volume, la dernière radio, la version vue et le choix
 * d'enregistrer l'historique (un choix de vie privée ne se renverse pas en passant) */
export function withDefaultPreferences(settings: Settings): Settings {
  const { volume, lastRadioId, historyEnabled, lastSeenVersion } = settings
  return { ...defaultSettings(), volume, lastRadioId, historyEnabled, lastSeenVersion }
}

export function hasDefaultPreferences(settings: Settings): boolean {
  return JSON.stringify(withDefaultPreferences(settings)) === JSON.stringify(settings)
}
