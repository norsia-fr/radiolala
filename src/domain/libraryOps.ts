// Opérations sur la bibliothèque. Elles modifient les objets en place (ce sont les données
// réactives des stores) et ne touchent qu'aux données : rien ici ne dépend de Vue.
import { collator } from '@/utils/names'
import { cloneData, newId, type Id } from './common'
import {
  radiosOf,
  type Folder,
  type Library,
  type LibraryItem,
  type Playlist,
  type Radio,
  type RadioData,
} from './library'

export interface Located {
  playlist: Playlist
  folder?: Folder
  /** liste qui contient l'élément : les éléments de la playlist ou les radios du dossier */
  list: LibraryItem[]
  index: number
  item: LibraryItem
}

export function locate(library: Library, id: Id): Located | undefined {
  for (const playlist of library.playlists) {
    for (const [index, item] of playlist.items.entries()) {
      if (item.id === id) return { playlist, list: playlist.items, index, item }
      if (item.kind === 'folder') {
        const childIndex = item.radios.findIndex((radio) => radio.id === id)
        const child = item.radios[childIndex]
        if (child) {
          return { playlist, folder: item, list: item.radios, index: childIndex, item: child }
        }
      }
    }
  }
  return undefined
}

export function findPlaylist(library: Library, id: Id): Playlist | undefined {
  return library.playlists.find((playlist) => playlist.id === id)
}

export function radioCount(playlist: Playlist): number {
  return playlist.items.reduce((n, item) => n + (item.kind === 'radio' ? 1 : item.radios.length), 0)
}

const FALLBACK_COLOR = '#0d6efd'

/** couleurs d'un nouvel élément : celles du dernier élément de premier niveau */
/**
 * couleurs d'un nouvel élément : la couleur qui suit, dans la palette, celle du dernier élément
 * (la couleur du nom suit le dernier élément)
 */
export function nextItemColors(
  playlist: Playlist,
  palette: readonly string[],
): { color: string; nameColor?: string } {
  const last = playlist.items.at(-1)
  const colors = palette.length > 0 ? palette : [FALLBACK_COLOR]
  const index = last ? colors.findIndex((c) => c.toLowerCase() === last.color.toLowerCase()) : -1
  const next = index >= 0 ? index + 1 : playlist.items.length
  const color = colors[next % colors.length] ?? FALLBACK_COLOR
  return last?.nameColor ? { color, nameColor: last.nameColor } : { color }
}

export function addRadio(playlist: Playlist, data: RadioData, folderId?: Id | null): Radio {
  const radio: Radio = { ...cloneData(data), kind: 'radio', id: newId() }
  const folder = folderId
    ? playlist.items.find((item): item is Folder => item.kind === 'folder' && item.id === folderId)
    : undefined
  if (folder) folder.radios.push(radio)
  else playlist.items.push(radio)
  return radio
}

export function addFolder(
  playlist: Playlist,
  data: Pick<Folder, 'name' | 'color' | 'nameColor' | 'description'>,
): Folder {
  const folder: Folder = { ...cloneData(data), kind: 'folder', id: newId(), radios: [] }
  playlist.items.push(folder)
  return folder
}

/** supprime une radio ou un dossier ; les radios d'un dossier peuvent être gardées à sa place */
export function removeItem(library: Library, id: Id, { keepFolderRadios = false } = {}): boolean {
  const found = locate(library, id)
  if (!found) return false
  const { list, index, item } = found
  if (item.kind === 'folder' && keepFolderRadios) list.splice(index, 1, ...item.radios)
  else list.splice(index, 1)
  return true
}

export interface MoveTarget {
  playlistId: Id
  /** dossier d'arrivée, ou null pour le premier niveau */
  folderId: Id | null
  /** élément devant lequel insérer, ou null pour placer à la fin */
  beforeId: Id | null
}

export function moveItem(library: Library, id: Id, target: MoveTarget): boolean {
  const found = locate(library, id)
  const playlist = findPlaylist(library, target.playlistId)
  if (!found || !playlist || target.beforeId === id) return false
  const { item } = found
  if (target.folderId === item.id) return false

  let destination: LibraryItem[] = playlist.items
  if (target.folderId !== null) {
    if (item.kind === 'folder') return false
    const folder = playlist.items.find((i) => i.kind === 'folder' && i.id === target.folderId)
    if (folder?.kind !== 'folder') return false
    destination = folder.radios
  }
  if (target.beforeId !== null && !destination.some((i) => i.id === target.beforeId)) return false

  found.list.splice(found.index, 1)
  const index =
    target.beforeId === null
      ? destination.length
      : destination.findIndex((i) => i.id === target.beforeId)
  destination.splice(index, 0, item)
  return true
}

/** déplace d'un cran vers le haut ou le bas, dans la même liste (clavier) */
export function shiftItem(library: Library, id: Id, offset: -1 | 1): boolean {
  const found = locate(library, id)
  if (!found) return false
  const { list, index, item } = found
  const target = index + offset
  if (target < 0 || target >= list.length) return false
  list.splice(index, 1)
  list.splice(target, 0, item)
  return true
}

export function removePlaylist(library: Library, id: Id): boolean {
  if (id === library.activePlaylistId) return false
  const index = library.playlists.findIndex((playlist) => playlist.id === id)
  if (index === -1) return false
  library.playlists.splice(index, 1)
  return true
}

/** ajoute à `target` les radios de `source` qu'elle n'a pas déjà (même adresse de flux) */
export function mergePlaylist(
  target: Playlist,
  source: Playlist,
): { added: number; skipped: number } {
  const known = new Set(Array.from(radiosOf(target), ({ radio }) => radio.streamUrl))
  let added = 0
  let skipped = 0
  const fresh = (radio: Radio): Radio | undefined => {
    if (known.has(radio.streamUrl)) {
      skipped++
      return undefined
    }
    known.add(radio.streamUrl)
    added++
    return { ...cloneData(radio), id: newId() }
  }

  for (const item of source.items) {
    if (item.kind === 'radio') {
      const radio = fresh(item)
      if (radio) target.items.push(radio)
      continue
    }
    const radios = item.radios.map(fresh).filter((radio) => radio !== undefined)
    if (radios.length === 0) continue
    const sameName = target.items.find(
      (i): i is Folder => i.kind === 'folder' && collator.compare(i.name, item.name) === 0,
    )
    if (sameName) sameName.radios.push(...radios)
    else target.items.push({ ...cloneData(item), id: newId(), radios })
  }
  return { added, skipped }
}

/** radios en double dans une playlist (même adresse de flux) : on garde la première, ou `keepId`
 * s'il fait partie du lot (la radio en cours d'écoute ne doit pas disparaître) */
export function duplicateIds(playlist: Playlist, keepId?: Id | null): Set<Id> {
  const keeper = new Map<string, Id>()
  for (const { radio } of radiosOf(playlist)) {
    if (!keeper.has(radio.streamUrl) || radio.id === keepId) keeper.set(radio.streamUrl, radio.id)
  }
  const ids = new Set<Id>()
  for (const { radio } of radiosOf(playlist)) {
    if (keeper.get(radio.streamUrl) !== radio.id) ids.add(radio.id)
  }
  return ids
}

/** retire ces radios, à la racine comme dans les dossiers (les dossiers restent) */
export function removeRadios(playlist: Playlist, ids: ReadonlySet<Id>): void {
  playlist.items = playlist.items.filter((item) => item.kind === 'folder' || !ids.has(item.id))
  for (const item of playlist.items) {
    if (item.kind === 'folder') item.radios = item.radios.filter((radio) => !ids.has(radio.id))
  }
}

/** oublie le volume mémorisé de chaque radio ; renvoie combien en avaient un */
export function forgetVolumes(playlists: readonly Playlist[]): number {
  let count = 0
  for (const playlist of playlists) {
    for (const { radio } of radiosOf(playlist)) {
      if (radio.volume === undefined) continue
      delete radio.volume
      count++
    }
  }
  return count
}

/** les volumes mémorisés de `from` reportés dans `into` (radio par radio) : remettre un
 * instantané ne doit pas défaire un volume réglé entre-temps depuis le player */
export function keepVolumes(into: Library, from: Library): Library {
  const volumes = new Map<Id, number | undefined>()
  for (const playlist of from.playlists) {
    for (const { radio } of radiosOf(playlist)) volumes.set(radio.id, radio.volume)
  }
  for (const playlist of into.playlists) {
    for (const { radio } of radiosOf(playlist)) {
      if (!volumes.has(radio.id)) continue
      const volume = volumes.get(radio.id)
      if (volume === undefined) delete radio.volume
      else radio.volume = volume
    }
  }
  return into
}

/** comparaison de deux états de la bibliothèque, volumes mis à part */
export function libraryKey(library: Library): string {
  return JSON.stringify(library, (key, value: unknown) => (key === 'volume' ? undefined : value))
}
