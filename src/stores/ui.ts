import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import type { Id } from '@/domain/common'
import { useLibraryStore } from './library'

export type Sheet =
  { kind: 'item'; id: Id } | { kind: 'new-radio'; folderId: Id | null } | { kind: 'playlists' }

export const useUiStore = defineStore('ui', () => {
  const libraryStore = useLibraryStore()
  const openFolders = reactive(new Set<Id>())
  const reorganizing = ref(false)
  const sheet = ref<Sheet | null>(null)
  /** élément à faire défiler jusqu'à l'écran (consommé par la liste) */
  const revealId = ref<Id | null>(null)

  function toggleFolder(id: Id) {
    if (openFolders.has(id)) openFolders.delete(id)
    else openFolders.add(id)
  }

  function reveal(id: Id) {
    const found = libraryStore.find(id)
    if (!found) return
    if (found.playlist.id !== libraryStore.library.activePlaylistId) {
      libraryStore.library.activePlaylistId = found.playlist.id
    }
    if (found.folder) openFolders.add(found.folder.id)
    revealId.value = id
  }

  return { openFolders, reorganizing, sheet, revealId, toggleFolder, reveal }
})
