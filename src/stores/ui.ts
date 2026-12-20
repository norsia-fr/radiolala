import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import type { Id } from '@/domain/common'
import { useLibraryStore } from './library'

export type Sheet = { kind: 'item'; id: Id }
export type PanelName = 'options' | 'history'
export type OptionsTab = 'add' | 'playlists' | 'appearance' | 'data'
export type AppearancePart = 'colors' | 'style' | 'display'
export type ColorsTool = 'create' | 'edit'
export type StyleGroup = 'player' | 'list' | 'names'
export type DataPart = 'export' | 'import' | 'cleanup'

export const useUiStore = defineStore('ui', () => {
  const libraryStore = useLibraryStore()
  const openFolders = reactive(new Set<Id>())
  const reorganizing = ref(false)
  const sheet = ref<Sheet | null>(null)
  /** un seul panneau latéral à la fois */
  const panel = ref<PanelName | null>(null)
  const optionsTab = ref<OptionsTab>('add')
  /** choix ouverts dans « Apparence » : retrouvés en revenant sur l'onglet (session seulement) */
  const appearancePart = ref<AppearancePart | null>(null)
  const colorsTool = ref<ColorsTool | null>(null)
  const styleGroup = ref<StyleGroup | null>(null)
  const dataPart = ref<DataPart | null>(null)
  /** élément à faire défiler jusqu'à l'écran (consommé par la liste) */
  const revealId = ref<Id | null>(null)
  /** playlist où « Ajouter » range les nouveautés (null : la playlist affichée) */
  const addTargetId = ref<Id | null>(null)
  /** aperçu d'une autre playlist dans la liste, sans changer la playlist courante */
  const previewId = ref<Id | null>(null)

  const playlistById = (id: Id | null) =>
    id ? libraryStore.library.playlists.find((p) => p.id === id) : undefined
  const addTarget = computed(() => playlistById(addTargetId.value) ?? libraryStore.activePlaylist)
  const previewed = computed(() => {
    const playlist = playlistById(previewId.value)
    return playlist && playlist !== libraryStore.activePlaylist ? playlist : undefined
  })
  watch(
    () => libraryStore.library.activePlaylistId,
    () => (previewId.value = null),
  )
  /** playlist montrée par la liste : l'aperçu s'il y en a un, sinon la courante */
  const shownPlaylist = computed(() => previewed.value ?? libraryStore.activePlaylist)

  function toggleFolder(id: Id) {
    if (openFolders.has(id)) openFolders.delete(id)
    else openFolders.add(id)
  }

  function reveal(id: Id) {
    const found = libraryStore.find(id)
    if (!found) return
    if (found.playlist !== shownPlaylist.value) {
      libraryStore.library.activePlaylistId = found.playlist.id
      previewId.value = null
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
    appearancePart,
    colorsTool,
    styleGroup,
    dataPart,
    revealId,
    addTargetId,
    addTarget,
    previewId,
    previewed,
    shownPlaylist,
    toggleFolder,
    reveal,
    openOptions,
    closePanelIfCovering,
    togglePanel,
  }
})
