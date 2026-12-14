import { onScopeDispose, ref } from 'vue'
import type { Id } from '@/domain/common'

export type DropPosition = 'before' | 'after' | 'into'
export interface DropIndicator {
  targetId: Id
  position: DropPosition
}
type Kind = 'radio' | 'folder'

const LONG_PRESS_MS = 300
const TOUCH_SLOP = 10
const EDGE = 60

/**
 * Les lignes portent data-id, data-kind et data-parent (id du dossier parent, vide sinon).
 * La saisie ne se fait que par la poignée : au doigt, après un appui long.
 */
export function useDragAndDrop(options: {
  onDrop: (id: Id, indicator: DropIndicator) => void
  /** bas de la zone masquée en haut de l'écran (player collant) */
  topInset: () => number
  bottomInset: () => number
}) {
  const dragging = ref<{ id: Id; kind: Kind } | null>(null)
  const indicator = ref<DropIndicator | null>(null)

  let pressTimer: ReturnType<typeof setTimeout> | undefined
  let start = { x: 0, y: 0 }
  let pointer = { x: 0, y: 0 }
  let clone: HTMLElement | undefined
  let offsetY = 0
  let scrollFrame = 0
  let handle: HTMLElement | undefined
  let pointerId = -1

  function rowOf(element: Element | null): HTMLElement | null {
    return element?.closest<HTMLElement>('[data-id]') ?? null
  }

  function onPointerDown(event: PointerEvent, id: Id, kind: Kind) {
    if (event.button !== 0 || dragging.value) return
    handle = event.currentTarget as HTMLElement
    pointerId = event.pointerId
    handle.setPointerCapture(pointerId)
    start = { x: event.clientX, y: event.clientY }
    pointer = { ...start }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', cancel)
    if (event.pointerType === 'mouse') begin(id, kind)
    else {
      pressTimer = setTimeout(() => {
        begin(id, kind)
        if ('vibrate' in navigator) navigator.vibrate(15)
      }, LONG_PRESS_MS)
    }
  }

  function begin(id: Id, kind: Kind) {
    pressTimer = undefined
    const row = handle ? rowOf(handle) : null
    if (!row) return
    dragging.value = { id, kind }
    const rect = row.getBoundingClientRect()
    offsetY = start.y - rect.top
    clone = row.cloneNode(true) as HTMLElement
    clone.classList.add('drag-clone')
    clone.removeAttribute('data-id')
    clone.setAttribute('aria-hidden', 'true')
    clone.style.width = `${String(rect.width)}px`
    clone.style.left = `${String(rect.left)}px`
    document.body.append(clone)
    document.addEventListener('keydown', onKeyDown)
    place()
    scrollFrame = requestAnimationFrame(autoScroll)
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerId !== pointerId) return
    pointer = { x: event.clientX, y: event.clientY }
    if (!dragging.value) {
      if (Math.hypot(pointer.x - start.x, pointer.y - start.y) > TOUCH_SLOP) cancel()
      return
    }
    event.preventDefault()
    place()
    updateIndicator()
  }

  function place() {
    if (clone) clone.style.top = `${String(pointer.y - offsetY)}px`
  }

  function updateIndicator() {
    const drag = dragging.value
    const row = rowOf(document.elementFromPoint(pointer.x, pointer.y))
    const id = row?.dataset.id
    if (!drag || !row || !id || id === drag.id || row.dataset.parent === drag.id) {
      indicator.value = null
      return
    }
    const rect = row.getBoundingClientRect()
    const ratio = (pointer.y - rect.top) / rect.height
    const parent = row.dataset.parent
    if (drag.kind === 'folder' && parent) {
      indicator.value = { targetId: parent, position: 'after' }
    } else if (row.dataset.kind === 'folder' && drag.kind === 'radio') {
      indicator.value = { targetId: id, position: ratio < 0.3 ? 'before' : 'into' }
    } else {
      indicator.value = { targetId: id, position: ratio < 0.5 ? 'before' : 'after' }
    }
  }

  function autoScroll() {
    const top = options.topInset() + EDGE
    const bottom = options.bottomInset() - EDGE
    let speed = 0
    if (pointer.y < top) speed = -Math.min(20, (top - pointer.y) / 3)
    else if (pointer.y > bottom) speed = Math.min(20, (pointer.y - bottom) / 3)
    if (speed !== 0) {
      window.scrollBy(0, speed)
      updateIndicator()
    }
    scrollFrame = requestAnimationFrame(autoScroll)
  }

  function onPointerUp(event: PointerEvent) {
    if (event.pointerId !== pointerId) return
    const drag = dragging.value
    const target = indicator.value
    cancel()
    if (drag && target) options.onDrop(drag.id, target)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    cancel()
  }

  function cancel() {
    clearTimeout(pressTimer)
    pressTimer = undefined
    cancelAnimationFrame(scrollFrame)
    if (handle?.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', cancel)
    document.removeEventListener('keydown', onKeyDown)
    clone?.remove()
    clone = undefined
    handle = undefined
    dragging.value = null
    indicator.value = null
  }

  onScopeDispose(cancel)

  return { dragging, indicator, onPointerDown, cancel }
}
