import { defineStore, storeToRefs } from 'pinia'
import { watch } from 'vue'
import {
  defaultAppearance,
  PALETTE_SIZE,
  type CustomPalette,
  type CustomStyle,
  type Shape,
  type UiColors,
} from '@/domain/appearance'
import { cloneData, newId, type Id } from '@/domain/common'
import type { Playlist } from '@/domain/library'
import {
  applyPalette,
  clearNameColors,
  fillColor,
  replaceColors,
  restoreColors,
  snapshotColors,
  type PaletteOrder,
} from '@/domain/paletteOps'
import { APPEARANCE } from '@/persistence/keys'
import { applyAppearance } from '@/theming/appearance'
import { randomPalette, randomShape } from '@/theming/random'
import { useLibraryStore } from './library'
import { useNoticesStore } from './notices'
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

/** même forme, sans tenir compte de « boutons en bas » (préférence d'ergonomie) */
export function sameShape(a: Shape, b: Shape): boolean {
  const strip = (shape: Shape) => ({
    ...shape,
    player: { ...shape.player, buttonsAtBottom: false },
  })
  return JSON.stringify(strip(a)) === JSON.stringify(strip(b))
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

  /** dernier changement annulable ; des changements successifs de même clé (générateur,
   * retouches) forment une seule session : « Annuler » revient à l'état d'avant la session */
  let session: { key: string | undefined; playlist: Playlist; undo: () => void } | null = null

  /** change l'apparence et/ou les couleurs de la liste ; « Annuler » rétablit tout, couleurs
   * des radios comprises (seul le dernier changement s'annule) */
  function change(message: string, mutate: (playlist: Playlist) => void, key?: string) {
    const playlist = activePlaylist.value
    if (key === undefined || session?.key !== key || session.playlist !== playlist) {
      const before = {
        colors: cloneData(appearance.value.colors),
        radios: [...appearance.value.radios],
        radioOrder: appearance.value.radioOrder,
        shape: cloneData(appearance.value.shape),
      }
      const radioColors = snapshotColors(playlist)
      session = {
        key,
        playlist,
        undo: () => {
          appearance.value.colors = before.colors
          appearance.value.radios = before.radios
          appearance.value.radioOrder = before.radioOrder
          appearance.value.shape = before.shape
          restoreColors(playlist, radioColors)
        },
      }
    }
    const { undo } = session
    mutate(playlist)
    notices.notify(message, 'info', 8000, {
      group: 'appearance',
      action: {
        label: 'Annuler',
        run: () => {
          undo()
          session = null
        },
      },
    })
  }

  /** palette du générateur, appliquée en direct : la première fois comme une palette choisie,
   * ensuite chaque radio garde sa place (pas de nouveau tirage pendant qu'on règle) */
  function generate(palette: { colors: UiColors; radios: readonly string[] }) {
    const continuing = session?.key === 'generator' && session.playlist === activePlaylist.value
    const previous = [...appearance.value.radios]
    change(
      'Couleurs créées.',
      (playlist) => {
        appearance.value.colors = cloneData(palette.colors)
        appearance.value.radios = [...palette.radios]
        if (continuing) replaceColors(playlist, previous, palette.radios)
        else applyPalette(playlist, palette.radios, appearance.value.radioOrder)
      },
      'generator',
    )
  }

  function setUiColor(key: keyof UiColors, color: string) {
    change(
      'Couleurs retouchées.',
      () => {
        appearance.value.colors[key] = color
      },
      'retouch',
    )
  }

  /** retouche une couleur de la palette des radios, et les radios qui la portent (si la
   * palette répète cette couleur, toutes ses occurrences suivent : la liste ne les distingue pas) */
  function setRadioColor(index: number, color: string) {
    const old = appearance.value.radios[index]?.toLowerCase()
    if (old === undefined) return
    change(
      'Couleurs retouchées.',
      (playlist) => {
        appearance.value.radios = appearance.value.radios.map((c) =>
          c.toLowerCase() === old ? color : c,
        )
        replaceColors(playlist, [old], [color])
      },
      'retouch',
    )
  }

  function choosePalette(palette: PaletteLike) {
    change(`Couleurs « ${palette.name} » appliquées.`, (playlist) => {
      appearance.value.colors = cloneData(palette.colors)
      appearance.value.radios = [...palette.radios]
      applyPalette(playlist, palette.radios, appearance.value.radioOrder)
    })
  }

  const ORDER_LABELS: Record<PaletteOrder, string> = {
    forward: 'dans l’ordre',
    reverse: 'dans l’ordre inverse',
    random: 'au hasard',
  }

  /** change l'ordre et recolore aussitôt la liste (au hasard : nouveau tirage à chaque appel) */
  function setRadioOrder(order: PaletteOrder) {
    change(`Couleurs des radios ${ORDER_LABELS[order]}.`, (playlist) => {
      appearance.value.radioOrder = order
      applyPalette(playlist, appearance.value.radios, order)
    })
  }

  function chooseStyle(style: StyleLike) {
    change(`Style « ${style.name} » appliqué.`, () => {
      const buttonsAtBottom = appearance.value.shape.player.buttonsAtBottom
      appearance.value.shape = cloneData(style.shape)
      appearance.value.shape.player.buttonsAtBottom = buttonsAtBottom
    })
  }

  function randomColors() {
    choosePalette({ name: 'au hasard', ...randomPalette() })
  }

  function randomStyle() {
    chooseStyle({
      name: 'au hasard',
      shape: randomShape(appearance.value.shape.player.buttonsAtBottom),
    })
  }

  function fillList(color: string) {
    change('Même couleur pour toutes les radios.', (playlist) => {
      appearance.value.radios = Array.from({ length: PALETTE_SIZE }, () => color)
      fillColor(playlist, color)
    })
  }

  function autoNameColors() {
    change('Noms en couleur automatique.', clearNameColors)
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
    savePalette,
    saveStyle,
    rename,
    remove,
  }
})
