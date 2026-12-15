import type { Id } from './common'
import type { Playlist } from './library'

export type PaletteOrder = 'forward' | 'reverse' | 'random'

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
  const ordered = order === 'reverse' ? [...colors].reverse() : [...colors]
  playlist.items.forEach((item, i) => {
    const color = top[i]
    if (!color) return
    item.color = color
    if (item.kind !== 'folder') return
    const start = ordered.indexOf(color) + 1
    const children = paletteSequence(colors, item.radios.length, order, random, start)
    item.radios.forEach((radio, j) => {
      const childColor = children[j]
      if (childColor) radio.color = childColor
    })
  })
}

export type ColorSnapshot = Map<Id, string>

export function snapshotColors(playlist: Playlist): ColorSnapshot {
  const snapshot: ColorSnapshot = new Map()
  for (const item of playlist.items) {
    snapshot.set(item.id, item.color)
    if (item.kind === 'folder') for (const radio of item.radios) snapshot.set(radio.id, radio.color)
  }
  return snapshot
}

export function restoreColors(playlist: Playlist, snapshot: ColorSnapshot): void {
  for (const item of playlist.items) {
    item.color = snapshot.get(item.id) ?? item.color
    if (item.kind === 'folder') {
      for (const radio of item.radios) radio.color = snapshot.get(radio.id) ?? radio.color
    }
  }
}

/** les couleurs de la liste, dans l'ordre, sans doublon : de quoi refaire une palette */
export function paletteFromPlaylist(playlist: Playlist, size: number): string[] {
  const seen: string[] = []
  const visit = (color: string) => {
    if (seen.length < size && !seen.includes(color)) seen.push(color)
  }
  for (const item of playlist.items) {
    visit(item.color)
    if (item.kind === 'folder') for (const radio of item.radios) visit(radio.color)
  }
  return seen
}
