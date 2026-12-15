<script setup lang="ts">
import { storeToRefs } from 'pinia'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useNoticesStore } from '@/stores/notices'

const store = useNoticesStore()
const { notices } = storeToRefs(store)
</script>

<template>
  <div class="notices" role="status">
    <p v-for="notice in notices" :key="notice.id" class="notice" :class="notice.kind">
      <span>{{ notice.text }}</span>
      <button
        v-if="notice.action"
        type="button"
        class="text-button"
        @click="store.runAction(notice)"
      >
        {{ notice.action.label }}
      </button>
      <button
        type="button"
        class="icon-button"
        aria-label="Fermer le message"
        @click="store.dismiss(notice.id)"
      >
        <AppIcon name="close" />
      </button>
    </p>
  </div>
</template>

<style scoped>
.notices {
  position: fixed;
  right: 1rem;
  bottom: calc(1rem + var(--bottom-inset));
  left: 1rem;
  z-index: 20;
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  pointer-events: none;
}

.notice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
  padding: 0.6rem 0.6rem 0.6rem 1rem;
  max-width: 36rem;
  border-radius: 0.6rem;
  background: var(--panel-bg);
  color: var(--panel-fg);
  box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.4);
  pointer-events: auto;
}

.notice.error {
  border-left: 4px solid var(--stop-bg);
}
</style>
