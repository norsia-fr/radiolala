<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'

/** une action de nettoyage : titre et explication à gauche, corbeille à droite */
defineProps<{ title: string }>()
defineEmits<{ run: [] }>()
</script>

<template>
  <div class="cleanup-action">
    <div class="text">
      <h4>{{ title }}</h4>
      <p><slot /></p>
    </div>
    <button type="button" class="trash" :aria-label="title" :title="title" @click="$emit('run')">
      <AppIcon name="trash" />
    </button>
  </div>
</template>

<style scoped>
.cleanup-action {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.85rem 0;
  border-top: 1px solid color-mix(in oklch, currentColor 12%, transparent);
}

.text {
  flex: 1;
  min-width: 0;
}

h4 {
  margin: 0 0 0.25rem;
  font-size: 0.95rem;
}

p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.4;
  opacity: 0.8;
}

.trash {
  display: grid;
  flex: none;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border: 0;
  border-radius: 0.6rem;
  background: var(--stop-bg);
  color: var(--stop-fg);
  font-size: 1.4rem;
  cursor: pointer;
  transition: filter 0.15s;
}

.trash:hover {
  filter: brightness(1.15);
}

.trash:focus-visible {
  outline: 2px solid var(--player-title);
  outline-offset: 2px;
}
</style>
