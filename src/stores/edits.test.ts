import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { radiosOf } from '@/domain/library'
import { useAppearanceStore } from './appearance'
import { GROUP_DELAY_MS, HISTORY_SIZE, UNDO_ZONE_ATTRIBUTE, useEditsStore } from './edits'
import { useLibraryStore } from './library'

/** une interaction dans le panneau Options, ailleurs, ou dans une fenêtre */
function touch(where: 'options' | 'elsewhere' | 'dialog') {
  const host = document.createElement(where === 'dialog' ? 'dialog' : 'div')
  if (where === 'options') host.setAttribute(UNDO_ZONE_ATTRIBUTE, '')
  const button = document.createElement('button')
  host.append(button)
  document.body.append(host)
  button.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  host.remove()
}

async function settle() {
  await nextTick()
  vi.advanceTimersByTime(GROUP_DELAY_MS)
}

describe('Annuler / Rétablir', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function setup() {
    const library = useLibraryStore()
    const appearance = useAppearanceStore()
    const edits = useEditsStore()
    touch('options')
    return { library, appearance, edits }
  }

  it('rien à annuler au départ', () => {
    const { edits } = setup()
    expect(edits.canUndo).toBe(false)
    expect(edits.canRedo).toBe(false)
  })

  it('annule et rétablit, bibliothèque et apparence ensemble', async () => {
    const { library, appearance, edits } = setup()
    const name = library.activePlaylist.name
    library.activePlaylist.name = 'Renommée'
    await settle()
    appearance.appearance.colors.pageBg = '#123456'
    await settle()

    edits.undo()
    expect(appearance.appearance.colors.pageBg).not.toBe('#123456')
    expect(library.activePlaylist.name).toBe('Renommée')
    edits.undo()
    expect(library.activePlaylist.name).toBe(name)
    expect(edits.canUndo).toBe(false)
    await settle()
    expect(edits.canUndo).toBe(false)

    edits.redo()
    edits.redo()
    expect(library.activePlaylist.name).toBe('Renommée')
    expect(appearance.appearance.colors.pageBg).toBe('#123456')
    expect(edits.canRedo).toBe(false)
  })

  it('regroupe les retouches rapprochées ; une modification en attente s’annule aussi', async () => {
    const { appearance, edits } = setup()
    const before = appearance.appearance.colors.pageBg
    for (const color of ['#111111', '#222222', '#333333']) {
      appearance.appearance.colors.pageBg = color
      await nextTick()
      vi.advanceTimersByTime(GROUP_DELAY_MS / 2)
    }
    expect(edits.canUndo).toBe(true)
    edits.undo()
    expect(appearance.appearance.colors.pageBg).toBe(before)
    expect(edits.canUndo).toBe(false)
  })

  it('une nouvelle modification efface ce qui pouvait être rétabli', async () => {
    const { appearance, edits } = setup()
    appearance.appearance.colors.pageBg = '#111111'
    await settle()
    edits.undo()
    expect(edits.canRedo).toBe(true)
    appearance.appearance.colors.pageBg = '#222222'
    await settle()
    expect(edits.canRedo).toBe(false)
  })

  it('le volume propre à une radio n’est pas une étape et n’est pas défait', async () => {
    const { library, edits } = setup()
    const radio = radiosOf(library.activePlaylist).next().value?.radio
    if (!radio) throw new Error('pas de radio')
    library.activePlaylist.name = 'Renommée'
    await settle()
    radio.volume = 0.3
    await settle()
    edits.undo()
    const after = radiosOf(library.activePlaylist).next().value?.radio
    expect(library.activePlaylist.name).not.toBe('Renommée')
    expect(after?.volume).toBe(0.3)
    expect(edits.canUndo).toBe(false)
  })

  it(`garde les ${String(HISTORY_SIZE)} dernières étapes`, async () => {
    const { appearance, edits } = setup()
    for (let i = 0; i < HISTORY_SIZE + 5; i++) {
      appearance.appearance.colors.pageBg = `#0000${(i + 16).toString(16).padStart(2, '0')}`
      await settle()
    }
    let steps = 0
    while (edits.canUndo) {
      edits.undo()
      steps++
    }
    expect(steps).toBe(HISTORY_SIZE)
    expect(appearance.appearance.colors.pageBg).toBe('#000014')
  })

  it('une modification faite ailleurs ne s’annule pas et vide l’historique', async () => {
    const { library, appearance, edits } = setup()
    appearance.appearance.colors.pageBg = '#111111'
    await settle()
    edits.undo()
    expect(edits.canRedo).toBe(true)
    touch('elsewhere')
    library.activePlaylist.name = 'Renommée ailleurs'
    await settle()
    expect(edits.canUndo).toBe(false)
    expect(edits.canRedo).toBe(false)
    expect(library.activePlaylist.name).toBe('Renommée ailleurs')
  })

  it('ailleurs, le volume d’une radio ne vide pas l’historique', async () => {
    const { library, appearance, edits } = setup()
    appearance.appearance.colors.pageBg = '#111111'
    await settle()
    touch('elsewhere')
    const radio = radiosOf(library.activePlaylist).next().value?.radio
    if (radio) radio.volume = 0.2
    await settle()
    expect(edits.canUndo).toBe(true)
  })

  it('une fenêtre ouverte depuis les options en fait partie', async () => {
    const { library, edits } = setup()
    touch('dialog')
    library.activePlaylist.name = 'Confirmée'
    await settle()
    expect(edits.canUndo).toBe(true)
    touch('elsewhere')
    touch('dialog')
    library.activePlaylist.name = 'Ailleurs'
    await settle()
    expect(edits.canUndo).toBe(false)
  })
})
