<script setup lang="ts">
import type { Block } from '@/domain/markdown'

defineProps<{ blocks: readonly Block[] }>()
</script>

<template>
  <template v-for="(block, i) in blocks" :key="i">
    <h4 v-if="block.kind === 'heading'">{{ block.text }}</h4>
    <p v-else :class="block.kind">
      <template v-for="(part, j) in block.parts" :key="j">
        <strong v-if="part.bold">{{ part.text }}</strong>
        <code v-else-if="part.code">{{ part.text }}</code>
        <template v-else>{{ part.text }}</template>
      </template>
    </p>
  </template>
</template>

<style scoped>
h4 {
  margin: 1rem 0 0.3rem;
  font-size: 0.95rem;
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

code {
  padding: 0 0.2em;
  border-radius: 0.25rem;
  background: color-mix(in oklch, currentColor 12%, transparent);
  font-size: 0.9em;
}
</style>
