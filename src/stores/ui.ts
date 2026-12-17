import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import type { Id } from '@/domain/common'
import { useLibraryStore } from './library'

export type Sheet = { kind: 'item'; id: Id } | { kind: 'new-radio'; folderId: Id | null }
export type PanelName = 'options' | 'history'
export type OptionsTab = 'add' | 'playlists' | 'order' | 'appearance' | 'data'

export const useUiStore = defineStore('ui', () => {
  const libraryStore = useLibraryStore()
  const openFolders = reactive(new Set<Id>())
  const reorganizing = ref(false)
  const sheet = ref<Sheet | null>(null)
  /** un seul panneau latéral à la fois */
  const panel = ref<PanelName | null>(null)
  const optionsTab = ref<OptionsTab>('add')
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

  function openOptions(tab?: OptionsTab) {
    if (tab) optionsTab.value = tab
    panel.value = 'options'
  }

  /** sur petit écran, le panneau masque la liste : le fermer pour montrer le résultat d'une action */
  function closePanelIfCovering() {
    if (window.matchMedia('(max-width: 48rem)').matches) panel.value = null
  }

  function togglePanel(name: PanelName) {
    panel.value = panel.value === name ? null : name
  }

  return {
    openFolders,
    reorganizing,
    sheet,
    panel,
    optionsTab,
    revealId,
    toggleFolder,
    reveal,
    openOptions,
    closePanelIfCovering,
    togglePanel,
  }
})
