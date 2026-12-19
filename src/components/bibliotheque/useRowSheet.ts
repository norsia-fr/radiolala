import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import type { Id } from '@/domain/common'
import { useAppearanceStore } from '@/stores/appearance'
import { useUiStore } from '@/stores/ui'

/** bouton « i » : à gauche, à droite ou masqué (la fiche ne s’ouvre plus : pas de mégarde) */
export function useRowSheet(id: () => Id) {
  const ui = useUiStore()
  const { reorganizing } = storeToRefs(ui)
  const { appearance } = storeToRefs(useAppearanceStore())

  const infoAt = computed(() => (reorganizing.value ? 'hidden' : appearance.value.shape.list.info))

  function open() {
    ui.sheet = { kind: 'item', id: id() }
  }

  return { infoAt, open }
}
