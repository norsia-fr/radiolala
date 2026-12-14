<script setup lang="ts">
import { computed } from 'vue'

export type IconName =
  | 'play'
  | 'pause'
  | 'stop'
  | 'volume'
  | 'mute'
  | 'lock'
  | 'unlock'
  | 'hourglass'
  | 'external'
  | 'close'
  | 'plus'

interface Shape {
  d: string
  fill?: boolean
}

const ICONS: Record<IconName, Shape[]> = {
  play: [{ d: 'M7 4.5v15l12.5-7.5z', fill: true }],
  pause: [{ d: 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z', fill: true }],
  stop: [
    { d: 'M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', fill: true },
  ],
  volume: [
    { d: 'M3.5 9h4l5-4v14l-5-4h-4z', fill: true },
    { d: 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12' },
  ],
  mute: [{ d: 'M3.5 9h4l5-4v14l-5-4h-4z', fill: true }, { d: 'M16 9.5l5 5M21 9.5l-5 5' }],
  lock: [{ d: 'M6 11h12v9H6z', fill: true }, { d: 'M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11' }],
  unlock: [{ d: 'M6 11h12v9H6z', fill: true }, { d: 'M8.5 11V7.5a3.5 3.5 0 0 1 6.9-.9' }],
  hourglass: [
    { d: 'M6 3h12M6 21h12' },
    { d: 'M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9' },
    { d: 'M9.5 19.5c0-2 2.5-3 2.5-4.5 0 1.5 2.5 2.5 2.5 4.5z', fill: true },
  ],
  external: [{ d: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5' }],
  close: [{ d: 'M6 6l12 12M18 6L6 18' }],
  plus: [{ d: 'M12 5v14M5 12h14' }],
}

const props = defineProps<{ name: IconName }>()
const shapes = computed(() => ICONS[props.name])
</script>

<template>
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      v-for="(shape, i) in shapes"
      :key="i"
      :d="shape.d"
      :fill="shape.fill ? 'currentColor' : 'none'"
      :stroke="shape.fill ? 'none' : 'currentColor'"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>

<style scoped>
.icon {
  width: 1em;
  height: 1em;
  flex: none;
}
</style>
