import { defineStore, storeToRefs } from 'pinia'
import { computed, watch } from 'vue'
import {
  defaultAppearance,
  defaultColors,
  defaultRadios,
  defaultShape,
  PALETTE_SIZE,
  type CustomPalette,
  type CustomStyle,
  type Shape,
  type UiColors,
  withErgonomics,
} from '@/domain/appearance'
import { cloneData, newId, type Id } from '@/domain/common'
import {
  applyPalette,
  clearNameColors,
  fillColor,
  replaceColors,
  type PaletteOrder,
} from '@/domain/paletteOps'
import { APPEARANCE } from '@/persistence/keys'
import { applyAppearance } from '@/theming/appearance'
import { randomPalette, randomShape } from '@/theming/random'
import { useLibraryStore } from './library'
import { usePersisted } from './persisted'

export interface PaletteLike {
  name: string
  colors: UiColors
  radios: readonly string[]
}

export interface StyleLike {
  name: string
  shape: Shape
}

export function sameColors(a: UiColors, b: UiColors): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** même forme, sans tenir compte des préférences d'ergonomie */
export function sameShape(a: Shape, b: Shape): boolean {
  return JSON.stringify(withErgonomics(a, b)) === JSON.stringify(b)
}

export const useAppearanceStore = defineStore('appearance', () => {
  const appearance = usePersisted(APPEARANCE, 'Apparence', defaultAppearance)
  const { activePlaylist } = storeToRefs(useLibraryStore())

  watch(
    () => [appearance.value.colors, appearance.value.shape] as const,
    ([colors, shape]) => {
      applyAppearance(colors, shape)
    },
    { deep: true, immediate: true },
  )

  /** palette du générateur, appliquée en direct : la première fois comme une palette choisie,
   * ensuite (continuing) chaque radio garde sa place, sans nouveau tirage pendant qu'on règle */
  function generate(palette: { colors: UiColors; radios: readonly string[] }, continuing: boolean) {
    const previous = [...appearance.value.radios]
    appearance.value.colors = cloneData(palette.colors)
    appearance.value.radios = [...palette.radios]
    if (continuing) replaceColors(activePlaylist.value, previous, palette.radios)
    else applyPalette(activePlaylist.value, palette.radios, appearance.value.radioOrder)
  }

  function setUiColor(key: keyof UiColors, color: string) {
    appearance.value.colors[key] = color
  }

  /** retouche une couleur de la palette des radios, et les radios qui la portent (si la
   * palette répète cette couleur, toutes ses occurrences suivent : la liste ne les distingue pas) */
  function setRadioColor(index: number, color: string) {
    const old = appearance.value.radios[index]?.toLowerCase()
    if (old === undefined) return
    appearance.value.radios = appearance.value.radios.map((c) =>
      c.toLowerCase() === old ? color : c,
    )
    replaceColors(activePlaylist.value, [old], [color])
  }

  function choosePalette(palette: PaletteLike) {
    appearance.value.colors = cloneData(palette.colors)
    appearance.value.radios = [...palette.radios]
    applyPalette(activePlaylist.value, palette.radios, appearance.value.radioOrder)
  }

  /** change l'ordre et recolore aussitôt la liste (au hasard : nouveau tirage à chaque appel) */
  function setRadioOrder(order: PaletteOrder) {
    appearance.value.radioOrder = order
    applyPalette(activePlaylist.value, appearance.value.radios, order)
  }

  function chooseStyle(style: StyleLike) {
    appearance.value.shape = withErgonomics(cloneData(style.shape), appearance.value.shape)
  }

  function randomColors() {
    choosePalette({ name: 'au hasard', ...randomPalette() })
  }

  function randomStyle() {
    chooseStyle({
      name: 'au hasard',
      shape: randomShape(appearance.value.shape),
    })
  }

  function fillList(color: string) {
    appearance.value.radios = Array.from({ length: PALETTE_SIZE }, () => color)
    fillColor(activePlaylist.value, color)
  }

  /** couleurs, ordre et forme du premier lancement ; palettes et styles personnels restent */
  const isDefault = computed(
    () =>
      sameColors(appearance.value.colors, defaultColors()) &&
      appearance.value.radios.join() === defaultRadios().join() &&
      appearance.value.radioOrder === 'forward' &&
      JSON.stringify(appearance.value.shape) === JSON.stringify(defaultShape()),
  )

  function resetToDefault() {
    appearance.value.radioOrder = 'forward'
    choosePalette({ name: 'par défaut', colors: defaultColors(), radios: defaultRadios() })
    appearance.value.shape = defaultShape()
  }

  function autoNameColors() {
    clearNameColors(activePlaylist.value)
  }

  function savePalette(name: string): CustomPalette {
    const palette: CustomPalette = {
      id: newId(),
      name,
      colors: cloneData(appearance.value.colors),
      radios: [...appearance.value.radios],
    }
    appearance.value.palettes.push(palette)
    return palette
  }

  function saveStyle(name: string): CustomStyle {
    const style: CustomStyle = { id: newId(), name, shape: cloneData(appearance.value.shape) }
    appearance.value.styles.push(style)
    return style
  }

  function rename(kind: 'palettes' | 'styles', id: Id, name: string) {
    const found = appearance.value[kind].find((item) => item.id === id)
    if (found) found.name = name
  }

  function remove(kind: 'palettes' | 'styles', id: Id) {
    if (kind === 'palettes') {
      appearance.value.palettes = appearance.value.palettes.filter((p) => p.id !== id)
    } else {
      appearance.value.styles = appearance.value.styles.filter((s) => s.id !== id)
    }
  }

  return {
    appearance,
    setRadioOrder,
    choosePalette,
    generate,
    setUiColor,
    setRadioColor,
    chooseStyle,
    randomColors,
    randomStyle,
    fillList,
    autoNameColors,
    isDefault,
    resetToDefault,
    savePalette,
    saveStyle,
    rename,
    remove,
  }
})
