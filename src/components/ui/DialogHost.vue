<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { ref, useTemplateRef, watch } from 'vue'
import { useDialogsStore } from '@/stores/dialogs'
import AppDialog from './AppDialog.vue'

const store = useDialogsStore()
const { current } = storeToRefs(store)
const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog')
const value = ref('')
let result: boolean | string | null = null

watch(current, (request) => {
  result = null
  if (request?.type === 'prompt') value.value = request.value
})

function accept() {
  if (current.value?.type === 'prompt') {
    const trimmed = value.value.trim()
    if (!trimmed) return
    result = trimmed
  } else {
    result = true
  }
  dialog.value?.close()
}
</script>

<template>
  <AppDialog
    v-if="current"
    :key="current.title"
    ref="dialog"
    :title="current.title"
    hide-close
    @close="store.settle(result)"
  >
    <form id="dialog-host-form" @submit.prevent="accept">
      <p v-if="current.message" class="message">{{ current.message }}</p>
      <label v-if="current.type === 'prompt'" class="field">
        {{ current.label }}
        <input v-model="value" type="text" required :maxlength="current.maxLength" autofocus />
      </label>
    </form>
    <template #footer>
      <button type="button" class="text-button" @click="dialog?.close()">Annuler</button>
      <button
        type="submit"
        form="dialog-host-form"
        class="text-button primary"
        :class="{ danger: current.danger }"
      >
        {{ current.confirmLabel ?? 'Valider' }}
      </button>
    </template>
  </AppDialog>
</template>

<style scoped>
.message {
  margin: 0 0 0.8rem;
  white-space: pre-line;
}
</style>
