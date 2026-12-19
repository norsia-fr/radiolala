<script setup lang="ts">
import type { Release } from '@/domain/changelog'
import AppDialog from './AppDialog.vue'
import MarkdownBlocks from './MarkdownBlocks.vue'

defineProps<{ title: string; releases: readonly Release[] }>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <AppDialog :title wide @close="emit('close')">
    <section v-for="release in releases" :key="release.version" class="release">
      <h3>{{ release.title }}</h3>
      <MarkdownBlocks :blocks="release.blocks" />
    </section>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </AppDialog>
</template>

<style scoped>
.release + .release {
  margin-top: 1.25rem;
}

h3 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
}
</style>
