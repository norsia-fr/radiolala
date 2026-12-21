<script setup lang="ts">
import { onMounted, useId, useTemplateRef } from 'vue'
import AppIcon from './AppIcon.vue'

/** hideClose : pas de croix quand la fenêtre a déjà son bouton Annuler */
defineProps<{ title: string; wide?: boolean; hideClose?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = useId()

onMounted(() => {
  dialog.value?.showModal()
})

function close() {
  dialog.value?.close()
}

function onClick(event: MouseEvent) {
  if (event.target === dialog.value) close()
}

defineExpose({ close })
</script>

<template>
  <dialog
    ref="dialog"
    class="app-dialog"
    :class="{ wide }"
    :aria-labelledby="titleId"
    @close="emit('close')"
    @click="onClick"
  >
    <div class="frame">
      <header>
        <h2 :id="titleId">
          <slot name="title">{{ title }}</slot>
        </h2>
        <slot name="header-actions" />
        <button
          v-if="!hideClose"
          type="button"
          class="icon-button"
          aria-label="Fermer"
          @click="close"
        >
          <AppIcon name="close" />
        </button>
      </header>
      <div class="body">
        <slot />
      </div>
      <footer v-if="$slots.footer">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.app-dialog {
  width: min(28rem, calc(100vw - 1.5rem));
  max-height: calc(100dvh - 2rem);
  padding: 0;
  border: 1px solid color-mix(in oklch, var(--panel-fg) 25%, transparent);
  border-radius: 0.9rem;
  background: var(--panel-bg);
  color: var(--panel-fg);
}

.app-dialog.wide {
  width: min(36rem, calc(100vw - 1.5rem));
}

.app-dialog::backdrop {
  background: rgb(0 0 0 / 0.6);
}

.frame {
  display: flex;
  flex-direction: column;
  max-height: inherit;
}

header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.8rem 0.8rem 0.4rem 1.2rem;
}

h2 {
  flex: 1;
  margin: 0;
  font-size: 1.2rem;
  overflow-wrap: anywhere;
}

.body {
  overflow: auto;
  padding: 0.4rem 1.2rem 1rem;
}

footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.8rem 1.2rem 1rem;
  border-top: 1px solid color-mix(in oklch, var(--panel-fg) 15%, transparent);
}
</style>
