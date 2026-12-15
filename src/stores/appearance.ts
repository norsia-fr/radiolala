import { defineStore, storeToRefs } from 'pinia'
import { watch } from 'vue'
import {
  defaultAppearance,
  PALETTE_SIZE,
  type CustomTheme,
  type Shape,
  type UiColors,
} from '@/domain/appearance'
import { cloneData, newId, type Id } from '@/domain/common'
import {
  applyPalette,
  paletteFromPlaylist,
  restoreColors,
  snapshotColors,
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

  /** applique l'apparence et la palette d'un thème ; « Annuler » rétablit tout, couleurs des
   * radios comprises */
  function applyTheme(theme: ThemeLike) {
    const before = {
      colors: cloneData(appearance.value.colors),
      shape: cloneData(appearance.value.shape),
    }
    const playlist = activePlaylist.value
    const radioColors = snapshotColors(playlist)
    const buttonsAtBottom = appearance.value.shape.player.buttonsAtBottom
    appearance.value.colors = cloneData(theme.colors)
    appearance.value.shape = cloneData(theme.shape)
    appearance.value.shape.player.buttonsAtBottom = buttonsAtBottom
    applyPalette(playlist, theme.palette)
    notices.notify(`Thème « ${theme.name} » appliqué.`, 'info', 8000, {
      group: 'theme',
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

  function randomTheme() {
    applyTheme({
      name: 'au hasard',
      colors: randomColors(),
      shape: randomShape(appearance.value.shape.player.buttonsAtBottom),
      palette: randomPalette(),
    })
  }

  /** la palette du thème enregistré : les couleurs actuelles de la liste */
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

  function renameTheme(id: Id, name: string) {
    const theme = appearance.value.themes.find((t) => t.id === id)
    if (theme) theme.name = name
  }

  function removeTheme(id: Id) {
    appearance.value.themes = appearance.value.themes.filter((t) => t.id !== id)
  }

  return { appearance, applyTheme, randomTheme, saveTheme, renameTheme, removeTheme }
})
