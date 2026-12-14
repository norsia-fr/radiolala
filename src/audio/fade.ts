export type Scheduler = (callback: () => void) => () => void

// requestAnimationFrame est suspendu dans un onglet caché : le minuteur de sommeil s'y déclenche
// souvent, d'où le repli sur setTimeout. Le volume est calculé d'après le temps écoulé, donc le
// fondu se termine à l'heure même si les appels sont espacés.
export const defaultScheduler: Scheduler = (callback) => {
  if (document.visibilityState === 'visible') {
    const id = requestAnimationFrame(callback)
    return () => {
      cancelAnimationFrame(id)
    }
  }
  const id = setTimeout(callback, 50)
  return () => {
    clearTimeout(id)
  }
}

export function fadeVolume(
  target: { volume: number },
  to: number,
  durationMs: number,
  onDone: () => void,
  { scheduler = defaultScheduler, now = () => performance.now() } = {},
): () => void {
  const from = target.volume
  const start = now()
  let cancelStep = () => {}
  const step = () => {
    const t = durationMs > 0 ? Math.min(1, (now() - start) / durationMs) : 1
    target.volume = to + (from - to) * (1 - t) ** 2
    if (t >= 1) onDone()
    else cancelStep = scheduler(step)
  }
  cancelStep = scheduler(step)
  return () => {
    cancelStep()
  }
}
