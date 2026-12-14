import { onScopeDispose } from 'vue'
import { useUiStore, type PanelName } from '@/stores/ui'

/** cibles où un glissement horizontal a déjà un sens (curseurs, saisie, poignées de déplacement) */
const IGNORED = 'input, select, textarea, .grip, [role="slider"]'
/** zone du bord réservée au geste « retour » du système */
const SYSTEM_EDGE = 50
const DISTANCE = 60
const SPEED = 0.4

const SIDES: Record<PanelName, 'left' | 'right'> = { options: 'left', history: 'right' }

function overlayOpen() {
  return document.querySelector('dialog:modal, :popover-open, .drag-clone') !== null
}

/**
 * Échap ferme le panneau ouvert ; au doigt, un glissement horizontal ouvre le panneau de son côté
 * (depuis la moitié de l'écran, hors bord système) et le referme vers son bord.
 */
export function usePanelGestures() {
  const ui = useUiStore()

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || !ui.panel || overlayOpen()) return
    ui.panel = null
  }

  let start: { x: number; y: number; t: number } | null = null
  let horizontal = false

  function onTouchStart(event: TouchEvent) {
    const touch = event.touches[0]
    start = null
    if (!touch || event.touches.length > 1 || overlayOpen()) return
    if (event.target instanceof Element && event.target.closest(IGNORED)) return
    if (!ui.panel) {
      const width = window.innerWidth
      const fromLeft = touch.clientX >= SYSTEM_EDGE && touch.clientX <= width / 2
      const fromRight = touch.clientX <= width - SYSTEM_EDGE && touch.clientX >= width / 2
      if (!fromLeft && !fromRight) return
    }
    start = { x: touch.clientX, y: touch.clientY, t: event.timeStamp }
    horizontal = false
  }

  function onTouchMove(event: TouchEvent) {
    const touch = event.touches[0]
    if (!start || !touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (!horizontal) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
      if (Math.abs(dx) < Math.abs(dy) * 1.5) {
        start = null
        return
      }
      horizontal = true
    }
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - start.t)
    if (Math.abs(dx) < DISTANCE && speed < SPEED) return
    const towardRight = dx > 0
    const open = ui.panel
    if (open) {
      if (towardRight === (SIDES[open] === 'left')) return
      ui.panel = null
    } else {
      const fromLeftHalf = start.x <= window.innerWidth / 2
      if (towardRight && fromLeftHalf) ui.panel = 'options'
      else if (!towardRight && !fromLeftHalf) ui.panel = 'history'
    }
    start = null
  }

  function onTouchEnd() {
    start = null
  }

  const passive = { passive: true }
  window.addEventListener('keydown', onKeyDown)
  document.addEventListener('touchstart', onTouchStart, passive)
  document.addEventListener('touchmove', onTouchMove, passive)
  document.addEventListener('touchend', onTouchEnd, passive)
  document.addEventListener('touchcancel', onTouchEnd, passive)
  onScopeDispose(() => {
    window.removeEventListener('keydown', onKeyDown)
    document.removeEventListener('touchstart', onTouchStart)
    document.removeEventListener('touchmove', onTouchMove)
    document.removeEventListener('touchend', onTouchEnd)
    document.removeEventListener('touchcancel', onTouchEnd)
  })
}
