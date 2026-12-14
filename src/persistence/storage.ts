import * as v from 'valibot'

export const PREFIX = 'radiolala:'

export interface PersistedSpec<TSchema extends v.GenericSchema> {
  key: string
  version: number
  schema: TSchema
  /** migrations[n] transforme des données de la version n en version n + 1 */
  migrations?: Readonly<Record<number, (data: unknown) => unknown>>
}

export type LoadResult<T> =
  | { status: 'absent' }
  | { status: 'ok'; value: T }
  | { status: 'rejected'; reason: 'json' | 'version' | 'schema'; backupKey: string | null }

export type SaveResult = 'ok' | 'quota' | 'error'

const EnvelopeSchema = v.strictObject({
  version: v.pipe(v.number(), v.integer(), v.minValue(1)),
  data: v.unknown(),
})

export function storageKey(key: string): string {
  return PREFIX + key
}

export function load<TSchema extends v.GenericSchema>(
  spec: PersistedSpec<TSchema>,
  storage: Storage = localStorage,
): LoadResult<v.InferOutput<TSchema>> {
  const key = storageKey(spec.key)
  const raw = storage.getItem(key)
  if (raw === null) return { status: 'absent' }

  const reject = (reason: 'json' | 'version' | 'schema') => {
    const backupKey = `${key}:rejete`
    try {
      storage.setItem(backupKey, raw)
      return { status: 'rejected', reason, backupKey } as const
    } catch {
      return { status: 'rejected', reason, backupKey: null } as const
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return reject('json')
  }
  const envelope = v.safeParse(EnvelopeSchema, parsed)
  if (!envelope.success) return reject('schema')

  let { version, data } = envelope.output
  if (version > spec.version) return reject('version')
  while (version < spec.version) {
    const migrate = spec.migrations?.[version]
    if (!migrate) return reject('version')
    try {
      data = migrate(data)
    } catch {
      return reject('schema')
    }
    version++
  }

  const result = v.safeParse(spec.schema, data)
  return result.success ? { status: 'ok', value: result.output } : reject('schema')
}

export function save<TSchema extends v.GenericSchema>(
  spec: PersistedSpec<TSchema>,
  value: v.InferOutput<TSchema>,
  storage: Storage = localStorage,
): SaveResult {
  try {
    storage.setItem(storageKey(spec.key), JSON.stringify({ version: spec.version, data: value }))
    return 'ok'
  } catch (error) {
    return error instanceof DOMException && error.name === 'QuotaExceededError' ? 'quota' : 'error'
  }
}

export interface Writer<T> {
  schedule: (value: T) => void
  flush: () => void
  cancel: () => void
}

export function createWriter<TSchema extends v.GenericSchema>(
  spec: PersistedSpec<TSchema>,
  {
    storage = localStorage,
    delay = 400,
    onError,
  }: { storage?: Storage; delay?: number; onError?: (result: SaveResult) => void } = {},
): Writer<v.InferOutput<TSchema>> {
  let pending: { value: v.InferOutput<TSchema> } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = () => {
    clearTimeout(timer)
    timer = undefined
    pending = undefined
  }
  const flush = () => {
    if (!pending) return
    const { value } = pending
    cancel()
    const result = save(spec, value, storage)
    if (result !== 'ok') onError?.(result)
  }
  return {
    schedule(value) {
      pending = { value }
      clearTimeout(timer)
      timer = setTimeout(flush, delay)
    },
    flush,
    cancel,
  }
}

export function flushWhenHidden(flush: () => void): () => void {
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') flush()
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    window.removeEventListener('pagehide', flush)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}

export function clearAll(storage: Storage = localStorage): void {
  const keys: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(PREFIX)) keys.push(key)
  }
  for (const key of keys) storage.removeItem(key)
}
