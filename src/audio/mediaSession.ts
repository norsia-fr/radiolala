import type { AudioEngine, EngineState } from './engine'

export interface MediaSessionHandlers {
  play: () => void
  stop: () => void
  previous: () => void
  next: () => void
}

const ACTIVE = new Set<EngineState['status']>(['loading', 'playing', 'reconnecting', 'stopping'])

export function connectMediaSession(
  engine: AudioEngine,
  handlers: MediaSessionHandlers,
  artwork: MediaImage[],
): () => void {
  if (!('mediaSession' in navigator)) return () => {}
  const session = navigator.mediaSession

  const actions: [MediaSessionAction, () => void][] = [
    ['play', handlers.play],
    ['pause', handlers.stop],
    ['stop', handlers.stop],
    ['previoustrack', handlers.previous],
    ['nexttrack', handlers.next],
  ]
  for (const [action, handler] of actions) {
    try {
      session.setActionHandler(action, handler)
    } catch {
      // action non prise en charge par ce navigateur
    }
  }

  let title: string | undefined
  const unsubscribe = engine.subscribe(({ station, status }) => {
    if (station && station.name !== title) {
      title = station.name
      session.metadata = new MediaMetadata({ title, artist: 'Radiolala', artwork })
    }
    session.playbackState = ACTIVE.has(status) ? 'playing' : station ? 'paused' : 'none'
  })

  return () => {
    unsubscribe()
    for (const [action] of actions) {
      try {
        session.setActionHandler(action, null)
      } catch {
        // idem
      }
    }
  }
}
