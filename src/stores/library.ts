import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { Id } from '@/domain/common'
import { createInitialLibrary } from '@/domain/initialLibrary'
import { findRadio, type Playlist } from '@/domain/library'
import { LIBRARY } from '@/persistence/keys'
import { usePersisted } from './persisted'

export const useLibraryStore = defineStore('library', () => {
  const library = usePersisted(LIBRARY, 'Playlists', () => createInitialLibrary())

  const activePlaylist = computed<Playlist>(() => {
    const { playlists, activePlaylistId } = library.value
    const active = playlists.find((p) => p.id === activePlaylistId) ?? playlists[0]
    if (!active) throw new Error('Bibliothèque sans playlist')
    return active
  })

  function find(radioId: Id) {
    return findRadio(library.value, radioId)
  }

  return { library, activePlaylist, find }
})
