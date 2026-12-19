<script setup lang="ts">
import type { Release } from '@/domain/changelog'
import AppDialog from './AppDialog.vue'

defineProps<{ title: string; releases: readonly Release[] }>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <AppDialog :title wide @close="emit('close')">
    <slot />
    <section v-for="release in releases" :key="release.version" class="release">
      <h3>{{ release.title }}</h3>
      <template v-for="(entry, i) in release.entries" :key="i">
        <p :class="entry.kind">
          <template v-for="(part, j) in entry.parts" :key="j">
            <strong v-if="part.bold">{{ part.text }}</strong>
            <code v-else-if="part.code">{{ part.text }}</code>
            <template v-else>{{ part.text }}</template>
          </template>
        </p>
      </template>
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

p {
  margin: 0.4rem 0;
  font-size: 0.92rem;
  line-height: 1.45;
}

.item,
.sub {
  position: relative;
  padding-left: 1rem;
}

.sub {
  margin-left: 1rem;
}

.item::before,
.sub::before {
  content: '•';
  position: absolute;
  left: 0;
  opacity: 0.6;
}

.sub::before {
  content: '◦';
}
</style>
