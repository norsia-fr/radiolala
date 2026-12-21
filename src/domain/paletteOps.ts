import type { Folder, Playlist, Radio } from './library'

import type { PaletteOrder } from './appearance'

export type { PaletteOrder }

/** suite de `count` couleurs tirées de la palette, jamais deux voisines identiques
 * (sauf palette d'une seule couleur) */
export function paletteSequence(
  colors: readonly string[],
  count: number,
  order: PaletteOrder = 'forward',
  random: () => number = Math.random,
  start = 0,
): string[] {
  const list = order === 'reverse' ? [...colors].reverse() : [...colors]
  if (list.length === 0) return []
  const result: string[] = []
  for (let i = 0; i < count; i++) {
    if (order === 'random') {
      const previous = result[i - 1]
      const choices = list.filter((c) => c !== previous)
      const pool = choices.length > 0 ? choices : list
      result.push(pool[Math.floor(random() * pool.length)] ?? (list[0] as string))
    } else {
      result.push(list[(start + i) % list.length] as string)
    }
  }
  return result
}

/** colore la playlist ; les radios d'un dossier suivent la palette à partir de la couleur
 * qui suit celle du dossier */
export function applyPalette(
  playlist: Playlist,
  colors: readonly string[],
  order: PaletteOrder = 'forward',
  random: () => number = Math.random,
): void {
  const top = paletteSequence(colors, playlist.items.length, order, random)
  playlist.items.forEach((item, i) => {
    const color = top[i]
    if (!color) return
    item.color = color
    if (item.kind !== 'folder') return
    colorFolderRadios(item, folderPalette(item, colors, order, random))
  })
}

/** les couleurs que `applyPalette` donnerait aux radios du dossier, à partir de la couleur
 * qui suit celle du dossier */
export function folderPalette(
  folder: Folder,
  colors: readonly string[],
  order: PaletteOrder = 'forward',
  random: () => number = Math.random,
): string[] {
  const ordered = order === 'reverse' ? [...colors].reverse() : [...colors]
  const start = ordered.indexOf(folder.color) + 1
  return paletteSequence(colors, folder.radios.length, order, random, start)
}

export function colorFolderRadios(folder: Folder, colors: readonly string[]): void {
  folder.radios.forEach((radio, i) => {
    const color = colors[i]
    if (color) radio.color = color
  })
}

type Colored = Playlist['items'][number] | Radio

function* everyItem(playlist: Playlist): Generator<Colored> {
  for (const item of playlist.items) {
    yield item
    if (item.kind === 'folder') yield* item.radios
  }
}

/** une même couleur pour toute la playlist, dossiers compris */
export function fillColor(playlist: Playlist, color: string): void {
  for (const item of everyItem(playlist)) item.color = color
}

export function hasNameColors(playlist: Playlist): boolean {
  for (const item of everyItem(playlist)) if (item.nameColor !== undefined) return true
  return false
}

/** noms en couleur automatique (lisible sur le fond de chaque ligne) */
export function clearNameColors(playlist: Playlist): void {
  for (const item of everyItem(playlist)) delete item.nameColor
}

/** les couleurs de la liste, dans l'ordre, sans doublon : de quoi refaire une palette */
export function paletteFromPlaylist(playlist: Playlist, size: number): string[] {
  const seen: string[] = []
  for (const { color } of everyItem(playlist)) {
    if (seen.length < size && !seen.includes(color)) seen.push(color)
  }
  return seen
}

/** remplace des couleurs de palette par d'autres (rang pour rang) partout dans la playlist :
 * chaque radio garde sa place dans la palette */
export function replaceColors(playlist: Playlist, from: readonly string[], to: readonly string[]) {
  const map = new Map<string, string>()
  from.forEach((color, i) => {
    const next = to[i]
    const key = color.toLowerCase()
    if (next !== undefined && !map.has(key)) map.set(key, next)
  })
  for (const item of everyItem(playlist)) {
    const next = map.get(item.color.toLowerCase())
    if (next !== undefined) item.color = next
  }
}
