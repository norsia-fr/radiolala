import { defineStore, storeToRefs } from 'pinia'
import { watch } from 'vue'
import {
  defaultAppearance,
  PALETTE_SIZE,
  type CustomPalette,
  type CustomTheme,
  type Shape,
  type UiColors,
} from '@/domain/appearance'
import { cloneData, newId, type Id } from '@/domain/common'
import type { Playlist } from '@/domain/library'
import {
  applyPalette,
  clearNameColors,
  fillColor,
  paletteFromPlaylist,
  restoreColors,
  snapshotColors,
  type PaletteOrder,
} from '@/domain/paletteOps'
import { BUILTIN_PALETTES } from '@/data/themes'
import { APPEARANCE } from '@/persistence/keys'
import { applyAppearance } from '@/theming/appearance'
import { randomColors, randomPalette, randomShape } from '@/theming/random'
import { useLibraryStore } from './library'
import { useNoticesStore } from './notices'
import { usePersisted } from './persisted'

export interface ThemeLike {
  name: string
  colors: UiColors
  shape: Shape
  palette: readonly string[]
}

/** même apparence, sans tenir compte de « boutons en bas » (préférence d'ergonomie) */
export function sameLook(
  a: Pick<ThemeLike, 'colors' | 'shape'>,
  b: Pick<ThemeLike, 'colors' | 'shape'>,
) {
  const strip = (shape: Shape) => ({
    ...shape,
    player: { ...shape.player, buttonsAtBottom: false },
  })
  return (
    JSON.stringify(a.colors) === JSON.stringify(b.colors) &&
    JSON.stringify(strip(a.shape)) === JSON.stringify(strip(b.shape))
  )
}

export const useAppearanceStore = defineStore('appearance', () => {
  const appearance = usePersisted(APPEARANCE, 'Apparence', defaultAppearance)
  const { activePlaylist } = storeToRefs(useLibraryStore())
  const notices = useNoticesStore()

  watch(
    () => [appearance.value.colors, appearance.value.shape] as const,
    ([colors, shape]) => {
      applyAppearance(colors, shape)
    },
    { deep: true, immediate: true },
  )

  /** modifie l'apparence et/ou les couleurs de la liste ; « Annuler » rétablit tout, couleurs
   * des radios comprises (seul le dernier changement s'annule) */
  function change(message: string, mutate: (playlist: Playlist) => void) {
    const before = {
      colors: cloneData(appearance.value.colors),
      shape: cloneData(appearance.value.shape),
    }
    const playlist = activePlaylist.value
    const radioColors = snapshotColors(playlist)
    mutate(playlist)
    notices.notify(message, 'info', 8000, {
      group: 'appearance',
      action: {
        label: 'Annuler',
        run: () => {
          appearance.value.colors = before.colors
          appearance.value.shape = before.shape
          restoreColors(playlist, radioColors)
        },
      },
    })
  }

  function applyTheme(theme: ThemeLike) {
    change(`Thème « ${theme.name} » appliqué.`, (playlist) => {
      const buttonsAtBottom = appearance.value.shape.player.buttonsAtBottom
      appearance.value.colors = cloneData(theme.colors)
      appearance.value.shape = cloneData(theme.shape)
      appearance.value.shape.player.buttonsAtBottom = buttonsAtBottom
      applyPalette(playlist, theme.palette)
    })
  }

  function randomTheme() {
    applyTheme({
      name: 'au hasard',
      colors: randomColors(),
      shape: randomShape(appearance.value.shape.player.buttonsAtBottom),
      palette: randomPalette(),
    })
  }

  function applyListPalette(name: string, colors: readonly string[], order: PaletteOrder) {
    change(`Palette « ${name} » appliquée.`, (playlist) => {
      applyPalette(playlist, colors, order)
    })
  }

  function fillList(color: string) {
    change('Même couleur pour toutes les radios.', (playlist) => {
      fillColor(playlist, color)
    })
  }

  function autoNameColors() {
    change('Noms en couleur automatique.', clearNameColors)
  }

  /** les couleurs actuelles de la liste, complétées en boucle jusqu'à 5 */
  function currentPalette(): string[] {
    const colors = paletteFromPlaylist(activePlaylist.value, PALETTE_SIZE)
    const source = colors.length > 0 ? colors : (BUILTIN_PALETTES[0]?.colors ?? ['#0d6efd'])
    return Array.from({ length: PALETTE_SIZE }, (_, i) => source[i % source.length] as string)
  }

  function saveTheme(name: string): CustomTheme {
    const theme: CustomTheme = {
      id: newId(),
      name,
      colors: cloneData(appearance.value.colors),
      shape: cloneData(appearance.value.shape),
      palette: currentPalette(),
    }
    appearance.value.themes.push(theme)
    return theme
  }

  function savePalette(name: string): CustomPalette {
    const palette: CustomPalette = { id: newId(), name, colors: currentPalette() }
    appearance.value.palettes.push(palette)
    return palette
  }

  function rename(kind: 'themes' | 'palettes', id: Id, name: string) {
    const found = appearance.value[kind].find((item) => item.id === id)
    if (found) found.name = name
  }

  function remove(kind: 'themes' | 'palettes', id: Id) {
    if (kind === 'themes')
      appearance.value.themes = appearance.value.themes.filter((t) => t.id !== id)
    else appearance.value.palettes = appearance.value.palettes.filter((p) => p.id !== id)
  }

  return {
    appearance,
    currentPalette,
    applyTheme,
    randomTheme,
    applyListPalette,
    fillList,
    autoNameColors,
    saveTheme,
    savePalette,
    rename,
    remove,
  }
})
