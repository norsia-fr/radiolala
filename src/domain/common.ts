import * as v from 'valibot'

export const IdSchema = v.pipe(v.string(), v.uuid())
export type Id = v.InferOutput<typeof IdSchema>

export const ColorSchema = v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/i), v.toLowerCase())

export const HttpUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2048),
  v.url(),
  v.check((value) => /^https?:\/\//i.test(value), 'Adresse http(s) attendue'),
)

export const TimestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0))

export const nameSchema = (max: number) =>
  v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(max))

// crypto.randomUUID() n'existe qu'en contexte sécurisé : l'appli servie en http sur le réseau
// local n'y a pas accès, contrairement à crypto.getRandomValues().
export function newId(): Id {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** copie profonde de données JSON ; contrairement à structuredClone, accepte les objets réactifs de Vue */
export function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
