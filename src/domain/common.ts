import * as v from 'valibot'

export const IdSchema = v.pipe(v.string(), v.uuid())
export type Id = v.InferOutput<typeof IdSchema>

export const ColorSchema = v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/i), v.toLowerCase())

/** adresse http(s) sans identifiant ni mot de passe (https://site-connu@piege.fr) */
export function isPlainHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.username === '' &&
      url.password === ''
    )
  } catch {
    return false
  }
}

export const HttpUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2048),
  v.url(),
  v.check(
    (value) => /^https?:\/\//i.test(value) && isPlainHttpUrl(value),
    'Adresse http(s) attendue',
  ),
)

export const TimestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(8.64e15))

// caractères invisibles qui inversent ou masquent le texte affiché ; les liants (U+200C, U+200D)
// restent : ils servent aux émojis composés et à certaines écritures
const INVISIBLE = /[\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/gu

/** une ligne : contrôles remplacés par une espace, caractères invisibles retirés */
export const cleanLine = (value: string) => value.replace(/\p{Cc}+/gu, ' ').replace(INVISIBLE, '')

/** un texte : comme une ligne, mais les retours à la ligne et tabulations sont gardés */
export const cleanText = (value: string) =>
  value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\t\n]/gu, '')
    .replace(INVISIBLE, '')

export const nameSchema = (max: number) =>
  v.pipe(
    v.string(),
    v.transform(cleanLine),
    v.trim(),
    v.minLength(1),
    v.maxLength(max),
    v.regex(/[^\s\u200c\u200d\ufe00-\ufe0f]/u, 'Nom invisible'),
  )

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
