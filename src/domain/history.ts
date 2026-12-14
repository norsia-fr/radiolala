import * as v from 'valibot'
import { TimestampSchema, cloneData } from './common'
import { RadioDataSchema, type Radio } from './library'

export const HISTORY_MAX = 100

export const HistoryEntrySchema = v.strictObject({
  radio: RadioDataSchema,
  playedAt: TimestampSchema,
})
export type HistoryEntry = v.InferOutput<typeof HistoryEntrySchema>

export const HistorySchema = v.pipe(v.array(HistoryEntrySchema), v.maxLength(HISTORY_MAX))
export type History = v.InferOutput<typeof HistorySchema>

export function recordPlay(history: History, radio: Radio, now = Date.now()): History {
  const { kind, id, volume, ...data } = cloneData(radio)
  const others = history.filter((entry) => entry.radio.streamUrl !== radio.streamUrl)
  return [{ radio: data, playedAt: now }, ...others].slice(0, HISTORY_MAX)
}
