<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { reactive, ref } from 'vue'
import ColorSwatches from '@/components/ui/ColorSwatches.vue'
import { nameSchema } from '@/domain/common'
import type { Playlist } from '@/domain/library'
import { nextItemColors } from '@/domain/libraryOps'
import { useAppearanceStore } from '@/stores/appearance'

export interface FolderFormResult {
  name: string
  color: string
  nameColor?: string
}

const props = defineProps<{ formId: string; playlist: Playlist }>()
const emit = defineEmits<{ save: [result: FolderFormResult] }>()

const { appearance } = storeToRefs(useAppearanceStore())
const colors = nextItemColors(props.playlist, appearance.value.radios)
const form = reactive({ name: '', color: colors.color })
const error = ref('')

function submit() {
  const name = v.safeParse(nameSchema(120), form.name)
  if (!name.success) {
    error.value = 'Indiquez un nom (120 caractères au plus).'
    return
  }
  error.value = ''
  emit('save', {
    name: name.output,
    color: form.color,
    ...(colors.nameColor ? { nameColor: colors.nameColor } : {}),
  })
}
</script>

<template>
  <form :id="formId" class="folder-form" novalidate @submit.prevent="submit">
    <label class="field">
      Nom du dossier
      <input v-model="form.name" type="text" required maxlength="120" />
      <span v-if="error" class="error">{{ error }}</span>
    </label>
    <ColorSwatches v-model="form.color" label="Couleur" :colors="appearance.radios" />
    <slot />
  </form>
</template>
