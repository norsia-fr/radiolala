import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import type { Id } from '@/domain/common'
import { useAppearanceStore } from '@/stores/appearance'
import { useUiStore } from '@/stores/ui'

export const LONG_PRESS_MS = 550
const MOVE_TOLERANCE_PX = 10

/**
 * Ouverture de la fiche d'une ligne : bouton « i » (à gauche, à droite ou masqué),
 * appui long au doigt, clic droit ou touche Menu.
 */
export function useRowSheet(id: () => Id) {
  const ui = useUiStore()
  const { reorganizing } = storeToRefs(ui)
  const { appearance } = storeToRefs(useAppearanceStore())

  const infoAt = computed(() => (reorganizing.value ? 'hidden' : appearance.value.shape.list.info))

  let timer: ReturnType<typeof setTimeout> | undefined
  let start = { x: 0, y: 0 }
  let swallowClick = false

  function open() {
    ui.sheet = { kind: 'item', id: id() }
  }

  function cancel() {
    clearTimeout(timer)
    timer = undefined
  }

  // iOS ne déclenche pas « contextmenu » sur un appui long : on le mesure nous-mêmes
  function onPointerDown(event: PointerEvent) {
    if (reorganizing.value || event.pointerType !== 'touch') return
    start = { x: event.clientX, y: event.clientY }
    cancel()
    timer = setTimeout(() => {
      timer = undefined
      swallowClick = true
      open()
    }, LONG_PRESS_MS)
  }

  function onPointerMove(event: PointerEvent) {
    if (timer === undefined) return
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > MOVE_TOLERANCE_PX) cancel()
  }

  function onContextMenu(event: MouseEvent) {
    if (reorganizing.value) return
    event.preventDefault()
    cancel()
    open()
  }

  /** le relâcher de l'appui long ne doit pas aussi lancer la radio ou ouvrir le dossier */
  function onClickCapture(event: MouseEvent) {
    if (!swallowClick) return
    swallowClick = false
    event.stopPropagation()
    event.preventDefault()
  }

  function onPointerEnd() {
    cancel()
    if (swallowClick) setTimeout(() => (swallowClick = false), 400)
  }

  const listeners = {
    pointerdown: onPointerDown,
    pointermove: onPointerMove,
    pointerup: onPointerEnd,
    pointercancel: onPointerEnd,
    contextmenu: onContextMenu,
  }

  return { infoAt, open, listeners, onClickCapture }
}
