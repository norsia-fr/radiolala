import * as v from 'valibot'
import { IdSchema } from './common'

const MinutesSchema = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(180))

export const SettingsSchema = v.strictObject({
  volume: v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
  lastRadioId: v.nullable(IdSchema),
  listHidden: v.boolean(),
  historyEnabled: v.boolean(),
  sleepTimer: v.strictObject({
    minutes: MinutesSchema,
    fadeSeconds: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(60)),
    presets: v.pipe(
      v.array(MinutesSchema),
      v.maxLength(12),
      v.transform((presets) => [...new Set(presets)].sort((a, b) => a - b)),
    ),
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
    sleepTimer: { minutes: 30, fadeSeconds: 5, presets: [5, 15, 30, 60, 120] },
    lastSeenVersion: null,
  }
}
