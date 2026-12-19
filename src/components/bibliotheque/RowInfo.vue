<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps<{ label: string; end?: boolean }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <button
    type="button"
    class="row-icon"
    :class="{ end }"
    :aria-label="label"
    @click="$emit('open')"
  >
    <AppIcon name="info" />
  </button>
</template>
