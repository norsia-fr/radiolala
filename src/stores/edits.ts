import { defineStore, storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { Appearance } from '@/domain/appearance'
import { radiosOf, type Library } from '@/domain/library'
import { useAppearanceStore } from './appearance'
import { useLibraryStore } from './library'

interface State {
  library: Library
  appearance: Appearance
}

export const HISTORY_SIZE = 50
/** les retouches rapprochées (glisser un sélecteur de couleur…) forment une seule étape */
export const GROUP_DELAY_MS = 500

/** le volume propre à une radio se règle depuis le player : ce n'est pas une modification à annuler */
const withoutVolume = (key: string, value: unknown) => (key === 'volume' ? undefined : value)

/** Annuler / Rétablir pour la bibliothèque et l'apparence : un instantané par étape */
export const useEditsStore = defineStore('edits', () => {
  const { library } = storeToRefs(useLibraryStore())
  const { appearance } = storeToRefs(useAppearanceStore())

  const serialize = () =>
    JSON.stringify({ library: library.value, appearance: appearance.value } satisfies State)
  const compared = (snapshot: string) => JSON.stringify(JSON.parse(snapshot), withoutVolume)

  const past = ref<string[]>([])
  const future = ref<string[]>([])
  let current = serialize()
  let timer: ReturnType<typeof setTimeout> | undefined

  /** une modification attend d'être regroupée : elle compte déjà comme annulable */
  const pending = ref(false)

  function commit() {
    timer = undefined
    pending.value = false
    const next = serialize()
    if (next === current) return
    const changed = compared(next) !== compared(current)
    if (changed) {
      past.value = [...past.value, current].slice(-HISTORY_SIZE)
      future.value = []
    }
    current = next
  }

  function flush() {
    if (timer === undefined) return
    clearTimeout(timer)
    commit()
  }

  watch(
    [library, appearance],
    () => {
      clearTimeout(timer)
      timer = undefined
      // la remise en place d'un instantané n'est pas une nouvelle modification
      if (serialize() === current) {
        pending.value = false
        return
      }
      timer = setTimeout(commit, GROUP_DELAY_MS)
      pending.value = true
    },
    { deep: true },
  )

  /** remet un instantané en place, en gardant les volumes actuels des radios */
  function restore(snapshot: string) {
    const state = JSON.parse(snapshot) as State
    const volumes = new Map<string, number | undefined>()
    for (const playlist of library.value.playlists) {
      for (const { radio } of radiosOf(playlist)) volumes.set(radio.id, radio.volume)
    }
    for (const playlist of state.library.playlists) {
      for (const { radio } of radiosOf(playlist)) {
        if (!volumes.has(radio.id)) continue
        const volume = volumes.get(radio.id)
        if (volume === undefined) delete radio.volume
        else radio.volume = volume
      }
    }
    library.value = state.library
    appearance.value = state.appearance
    current = serialize()
  }

  function undo() {
    flush()
    const previous = past.value.at(-1)
    if (previous === undefined) return
    past.value = past.value.slice(0, -1)
    future.value = [...future.value, current]
    restore(previous)
  }

  function redo() {
    flush()
    const next = future.value.at(-1)
    if (next === undefined) return
    future.value = future.value.slice(0, -1)
    past.value = [...past.value, current]
    restore(next)
  }

  return {
    canUndo: computed(() => past.value.length > 0 || pending.value),
    canRedo: computed(() => future.value.length > 0),
    undo,
    redo,
    flush,
  }
})
