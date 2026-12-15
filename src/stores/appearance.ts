import { defineStore } from 'pinia'
import { watch } from 'vue'
import { defaultAppearance } from '@/domain/appearance'
import { APPEARANCE } from '@/persistence/keys'
import { applyAppearance } from '@/theming/appearance'
import { usePersisted } from './persisted'

export const useAppearanceStore = defineStore('appearance', () => {
  const appearance = usePersisted(APPEARANCE, 'Apparence', defaultAppearance)
  watch(
    () => [appearance.value.colors, appearance.value.shape] as const,
    ([colors, shape]) => {
      applyAppearance(colors, shape)
    },
    { deep: true, immediate: true },
  )
  return { appearance }
})
