import * as v from 'valibot'
import {
  ColorSchema,
  HttpUrlSchema,
  IdSchema,
  TimestampSchema,
  cleanLine,
  cleanText,
  nameSchema,
  cloneData,
  newId,
  type Id,
} from './common'

const TextSchema = v.pipe(v.string(), v.transform(cleanText), v.trim(), v.maxLength(1000))

const TagsSchema = v.pipe(
  v.array(
    v.pipe(
      v.string(),
      v.transform(cleanLine),
      v.trim(),
      v.toLowerCase(),
      v.minLength(1),
      v.maxLength(50),
    ),
  ),
  v.maxLength(30),
  v.transform((tags) => [...new Set(tags)]),
)

const radioData = {
  name: nameSchema(120),
  streamUrl: HttpUrlSchema,
  homepage: v.optional(HttpUrlSchema),
  description: v.optional(TextSchema),
  tags: TagsSchema,
  country: v.optional(v.pipe(v.string(), v.regex(/^[A-Z]{2}$/))),
  languages: v.pipe(v.array(v.pipe(v.string(), v.regex(/^[a-z]{2,3}$/))), v.maxLength(10)),
  codec: v.optional(v.pipe(v.string(), v.transform(cleanLine), v.trim(), v.maxLength(20))),
  bitrate: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000))),
  radioBrowserId: v.optional(IdSchema),
  color: ColorSchema,
  nameColor: v.optional(ColorSchema),
}

const folderData = {
  name: nameSchema(120),
  description: v.optional(TextSchema),
  color: ColorSchema,
  nameColor: v.optional(ColorSchema),
  /** fond de la liste dépliée ; absent : nuance de la couleur du dossier */
  listColor: v.optional(ColorSchema),
}

export const RadioDataSchema = v.strictObject(radioData)
export type RadioData = v.InferOutput<typeof RadioDataSchema>

export const RadioSchema = v.strictObject({
  kind: v.literal('radio'),
  id: IdSchema,
  ...radioData,
  volume: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(1))),
})
export type Radio = v.InferOutput<typeof RadioSchema>

export const FolderSchema = v.strictObject({
  kind: v.literal('folder'),
  id: IdSchema,
  ...folderData,
  radios: v.pipe(v.array(RadioSchema), v.maxLength(1000)),
})
export type Folder = v.InferOutput<typeof FolderSchema>

export const LibraryItemSchema = v.variant('kind', [RadioSchema, FolderSchema])
export type LibraryItem = v.InferOutput<typeof LibraryItemSchema>

export const PlaylistSchema = v.strictObject({
  id: IdSchema,
  name: nameSchema(80),
  createdAt: TimestampSchema,
  items: v.pipe(v.array(LibraryItemSchema), v.maxLength(2000)),
})
export type Playlist = v.InferOutput<typeof PlaylistSchema>

export const MAX_PLAYLISTS = 100

export const LibrarySchema = v.pipe(
  v.strictObject({
    playlists: v.pipe(v.array(PlaylistSchema), v.minLength(1), v.maxLength(MAX_PLAYLISTS)),
    activePlaylistId: IdSchema,
  }),
  v.check(
    (library) => library.playlists.some((p) => p.id === library.activePlaylistId),
    'La playlist active n’existe pas',
  ),
  v.check((library) => hasUniqueIds(library.playlists), 'Identifiants en double'),
)
export type Library = v.InferOutput<typeof LibrarySchema>

export const PlaylistTemplateSchema = v.strictObject({
  name: nameSchema(80),
  items: v.pipe(
    v.array(
      v.variant('kind', [
        v.strictObject({ kind: v.literal('radio'), ...radioData }),
        v.strictObject({
          kind: v.literal('folder'),
          ...folderData,
          radios: v.pipe(
            v.array(v.strictObject({ kind: v.literal('radio'), ...radioData })),
            v.maxLength(1000),
          ),
        }),
      ]),
    ),
    v.maxLength(2000),
  ),
})
export type PlaylistTemplate = v.InferOutput<typeof PlaylistTemplateSchema>

export function* radiosOf(playlist: Playlist): Generator<{ radio: Radio; folder?: Folder }> {
  for (const item of playlist.items) {
    if (item.kind === 'radio') yield { radio: item }
    else for (const radio of item.radios) yield { radio, folder: item }
  }
}

export function findRadio(
  library: Library,
  radioId: Id,
): { playlist: Playlist; radio: Radio; folder?: Folder } | undefined {
  for (const playlist of library.playlists) {
    for (const found of radiosOf(playlist)) {
      if (found.radio.id === radioId) return { playlist, ...found }
    }
  }
  return undefined
}

export function hasUniqueIds(playlists: readonly Playlist[]): boolean {
  const seen = new Set<string>()
  const add = (id: string) => {
    if (seen.has(id)) return false
    seen.add(id)
    return true
  }
  return playlists.every(
    (playlist) =>
      add(playlist.id) &&
      playlist.items.every(
        (item) => add(item.id) && (item.kind === 'radio' || item.radios.every((r) => add(r.id))),
      ),
  )
}

type WithoutIds<T> = T extends { radios: (infer R)[] }
  ? Omit<T, 'id' | 'radios'> & { radios: WithoutIds<R>[] }
  : Omit<T, 'id'>

function withNewIds(item: WithoutIds<LibraryItem>): LibraryItem {
  if (item.kind === 'radio') return { ...cloneData(item), id: newId() }
  return {
    ...cloneData(item),
    id: newId(),
    radios: item.radios.map((radio) => ({ ...cloneData(radio), id: newId() })),
  }
}

export function createPlaylist(
  name: string,
  items: readonly WithoutIds<LibraryItem>[] = [],
  now = Date.now(),
): Playlist {
  return { id: newId(), name, createdAt: now, items: items.map(withNewIds) }
}

export function duplicatePlaylist(playlist: Playlist, name: string, now = Date.now()): Playlist {
  return createPlaylist(name, playlist.items, now)
}

export function playlistFromTemplate(template: PlaylistTemplate, now = Date.now()): Playlist {
  return createPlaylist(template.name, template.items, now)
}

/** un nom déjà pris reçoit un numéro : « Jazz (2) » */
export function freeName(name: string, taken: readonly string[]): string {
  if (!taken.includes(name)) return name
  for (let i = 2; ; i++) {
    const candidate = `${name.slice(0, 74)} (${String(i)})`
    if (!taken.includes(candidate)) return candidate
  }
}
