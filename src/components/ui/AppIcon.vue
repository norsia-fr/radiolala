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
  | 'info'
  | 'eye'
  | 'radio'
  | 'folder'
  | 'copy'
  | 'palette'
  | 'shapes'
  | 'layout'
  | 'grip'
  | 'chevron'
  | 'folder-plus'
  | 'move'
  | 'edit'
  | 'trash'
  | 'list'
  | 'options'
  | 'check'
  | 'history'
  | 'search'
  | 'filter'
  | 'warning'
  | 'brush'
  | 'dice'
  | 'undo'
  | 'redo'
  | 'data'
  | 'export'
  | 'import'
  | 'broom'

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
  info: [{ d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5' }, { d: 'M12 7.2v.1' }],
  grip: [
    {
      d: 'M9 5.5a1.5 1.5 0 1 0 0 .1zM15 5.5a1.5 1.5 0 1 0 0 .1zM9 12a1.5 1.5 0 1 0 0 .1zM15 12a1.5 1.5 0 1 0 0 .1zM9 18.5a1.5 1.5 0 1 0 0 .1zM15 18.5a1.5 1.5 0 1 0 0 .1z',
      fill: true,
    },
  ],
  chevron: [{ d: 'M9 6l6 6-6 6' }],
  'folder-plus': [
    {
      d: 'M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z',
    },
    { d: 'M12 11v6M9 14h6' },
  ],
  move: [{ d: 'M8 7l4-4 4 4M8 17l4 4 4-4M12 3v18' }],
  edit: [{ d: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4' }],
  trash: [{ d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' }],
  check: [{ d: 'M4.5 12.5l5 5 10-11' }],
  eye: [
    { d: 'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z' },
    { d: 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
  ],
  radio: [
    { d: 'M4 9h16v11H4zM7 9l10-5M7 13h3M7 16.5h3' },
    { d: 'M15 12.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
  ],
  folder: [{ d: 'M3.5 6h6l2 2.5h9V19h-17z' }],
  copy: [{ d: 'M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4' }],
  palette: [
    {
      d: 'M12 3.5a8.5 8.5 0 0 0 0 17c1.1 0 1.8-.7 1.8-1.6 0-1.2-1-1.6-1-2.7 0-.9.7-1.6 1.6-1.6h2.4a3.7 3.7 0 0 0 3.7-3.7c0-4.2-3.8-7.4-8.5-7.4z',
    },
    { d: 'M7.5 12v.1M9 8v.1M14 7v.1' },
  ],
  shapes: [
    { d: 'M4 13.5h6.5V20H4zM16.5 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM16.5 13.5l4 6.5h-8z' },
  ],
  layout: [{ d: 'M4 4h16v16H4zM4 9.5h16M10 9.5V20' }],
  options: [
    { d: 'M3.5 7h9M18.5 7h2M3.5 17h3M12.5 17h8' },
    {
      d: 'M15.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM9.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    },
  ],
  history: [{ d: 'M4.5 13a8 8 0 1 0 2-6.3M4 3.5V7.5h4M12 8v4.5l3 2' }],
  list: [{ d: 'M8 6h13M8 12h13M8 18h13M3.5 6h.1M3.5 12h.1M3.5 18h.1' }],
  search: [{ d: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3L20.5 20.5' }],
  filter: [{ d: 'M3.5 5h17l-6.5 7.5v6l-4 2v-8z' }],
  dice: [
    {
      d: 'M5.5 4h13a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z',
    },
    { d: 'M8.5 8.5h.1M15.5 8.5h.1M12 12h.1M8.5 15.5h.1M15.5 15.5h.1' },
  ],
  brush: [
    { d: 'M20 4.5c-3 1.5-7.5 5.5-9.5 8.5l2 2c3-2 7-6.5 8.5-9.5z' },
    { d: 'M10.5 13.5c-2 0-3.5 1.5-3.5 3.5 0 1.2-.8 2.2-2.5 2.5 3 1.5 7.5.5 8-3.5z', fill: true },
  ],
  warning: [{ d: 'M12 3.5L2.5 20h19zM12 10v4.5' }, { d: 'M12 17.3v.1' }],
  undo: [{ d: 'M8.5 13.5L4 9l4.5-4.5M4 9h10.5a5.5 5.5 0 0 1 0 11H10' }],
  data: [{ d: 'M8 4v12M4.5 12.5L8 16l3.5-3.5M16 20V8M12.5 11.5L16 8l3.5 3.5' }],
  export: [{ d: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M4 14v6h16v-6' }],
  import: [{ d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M4 14v6h16v-6' }],
  broom: [
    {
      d: 'M20 4l-7.5 7.5M9.5 9.5l5 5M9.5 9.5C6.5 10 4.5 12.5 4 20c4-.5 8-2 10.5-5.5M8 15l-2 3M11 16.5l-1.5 2.5',
    },
  ],
  redo: [{ d: 'M15.5 13.5L20 9l-4.5-4.5M20 9H9.5a5.5 5.5 0 0 0 0 11H14' }],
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
