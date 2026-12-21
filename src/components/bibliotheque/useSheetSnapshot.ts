import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { cloneData } from '@/domain/common'
import { keepVolumes, libraryKey } from '@/domain/libraryOps'
import { useLibraryStore } from '@/stores/library'

/** « Tout annuler » d'une fiche : la bibliothèque telle qu'à son ouverture (volumes gardés) */
export function useSheetSnapshot() {
  const { library } = storeToRefs(useLibraryStore())
  const initial = cloneData(library.value)
  const initialKey = libraryKey(initial)
  const changed = computed(() => libraryKey(library.value) !== initialKey)

  function revert() {
    library.value = keepVolumes(cloneData(initial), library.value)
  }

  return { changed, revert }
}
