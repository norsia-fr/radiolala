import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { Id } from '@/domain/common'
import { createInitialLibrary } from '@/domain/initialLibrary'
import { findRadio, radiosOf, type Playlist, type Radio } from '@/domain/library'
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

  /** plusieurs éléments, ou un dossier de plusieurs radios : il y a quelque chose à ordonner */
  const canReorder = computed(
    () =>
      activePlaylist.value.items.length > 1 ||
      activePlaylist.value.items.some((item) => item.kind === 'folder' && item.radios.length > 1),
  )

  function find(radioId: Id) {
    return findRadio(library.value, radioId)
  }

  /** même flux dans la playlist courante d'abord, puis dans les autres */
  function findByStreamUrl(streamUrl: string): Radio | undefined {
    const playlists = [
      activePlaylist.value,
      ...library.value.playlists.filter((p) => p !== activePlaylist.value),
    ]
    for (const playlist of playlists) {
      for (const { radio } of radiosOf(playlist)) if (radio.streamUrl === streamUrl) return radio
    }
    return undefined
  }

  function inActivePlaylist(streamUrl: string) {
    return Array.from(radiosOf(activePlaylist.value)).some(
      ({ radio }) => radio.streamUrl === streamUrl,
    )
  }

  return { library, activePlaylist, canReorder, find, findByStreamUrl, inActivePlaylist }
})
