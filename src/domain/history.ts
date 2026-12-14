import * as v from 'valibot'
import { TimestampSchema, cloneData } from './common'
import { RadioDataSchema, type Radio } from './library'

export const HISTORY_MAX = 100

export const HistoryEntrySchema = v.strictObject({
  radio: RadioDataSchema,
  playedAt: TimestampSchema,
  /** temps d'écoute cumulé de ce flux */
  listenedSeconds: v.pipe(v.number(), v.integer(), v.minValue(0)),
})
export type HistoryEntry = v.InferOutput<typeof HistoryEntrySchema>

export const HistorySchema = v.pipe(v.array(HistoryEntrySchema), v.maxLength(HISTORY_MAX))
export type History = v.InferOutput<typeof HistorySchema>

export function recordPlay(history: History, radio: Radio, now = Date.now()): History {
  const { kind, id, volume, ...data } = cloneData(radio)
  const previous = history.find((entry) => entry.radio.streamUrl === radio.streamUrl)
  const others = history.filter((entry) => entry !== previous)
  const listenedSeconds = previous?.listenedSeconds ?? 0
  return [{ radio: data, playedAt: now, listenedSeconds }, ...others].slice(0, HISTORY_MAX)
}

/** ajoute du temps d'écoute à l'entrée du flux (rien si le flux n'est pas dans l'historique) */
export function addListening(history: History, streamUrl: string, seconds: number): History {
  if (seconds <= 0) return history
  return history.map((entry) =>
    entry.radio.streamUrl === streamUrl
      ? { ...entry, listenedSeconds: entry.listenedSeconds + Math.round(seconds) }
      : entry,
  )
}

export function totalListening(history: History): number {
  return history.reduce((sum, entry) => sum + entry.listenedSeconds, 0)
}
