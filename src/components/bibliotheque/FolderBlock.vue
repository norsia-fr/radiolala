<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, inject } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Folder } from '@/domain/library'
import { useUiStore } from '@/stores/ui'
import { readableTextColor, shadowFor } from '@/utils/color'
import { DND } from './dnd'
import RowInfo from './RowInfo.vue'
import { useRowSheet } from './useRowSheet'
import RadioRow from './RadioRow.vue'

const props = defineProps<{ folder: Folder }>()

const ui = useUiStore()
const { reorganizing } = storeToRefs(ui)
const dnd = inject(DND)
const sheet = useRowSheet(() => props.folder.id)

const open = computed(() => ui.openFolders.has(props.folder.id))
const drop = computed(() =>
  dnd?.indicator.value?.targetId === props.folder.id ? dnd.indicator.value.position : null,
)
const colors = computed(() => {
  const text = props.folder.nameColor ?? readableTextColor(props.folder.color)
  return { backgroundColor: props.folder.color, color: text, '--shadow-color': shadowFor(text) }
})
const tint = computed(() => ({
  backgroundColor: `color-mix(in oklch, ${props.folder.color} 22%, var(--page-bg))`,
}))

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
  event.preventDefault()
  dnd?.shift(props.folder.id, event.key === 'ArrowUp' ? -1 : 1)
}
</script>

<template>
  <li
    class="folder-block"
    :class="{
      dragged: dnd?.dragging.value?.id === folder.id,
      'drop-before': drop === 'before',
      'drop-after': drop === 'after',
    }"
  >
    <div
      class="row folder"
      :class="{ 'drop-into': drop === 'into', 'bare-start': sheet.infoAt.value !== 'left' }"
      :style="colors"
      :data-id="folder.id"
      data-kind="folder"
      data-parent=""
      v-on="sheet.listeners"
      @click.capture="sheet.onClickCapture"
    >
      <RowInfo
        v-if="sheet.infoAt.value === 'left'"
        :label="`Fiche du dossier ${folder.name}`"
        @open="sheet.open"
      />
      <button
        type="button"
        class="row-main"
        :aria-expanded="open"
        @click="ui.toggleFolder(folder.id)"
      >
        <AppIcon name="chevron" class="chevron" :class="{ open }" />
        {{ folder.name }}
        <span class="count">({{ folder.radios.length }})</span>
      </button>
      <RowInfo
        v-if="sheet.infoAt.value === 'right'"
        end
        :label="`Fiche du dossier ${folder.name}`"
        @open="sheet.open"
      />
      <button
        v-if="reorganizing && dnd"
        type="button"
        class="grip"
        :aria-label="`Déplacer le dossier ${folder.name} (flèches haut et bas)`"
        @pointerdown="dnd.onPointerDown($event, folder.id, 'folder')"
        @keydown="onKeyDown"
      >
        <AppIcon name="grip" />
      </button>
    </div>
    <ul v-if="open" class="children" :style="tint">
      <RadioRow v-for="radio in folder.radios" :key="radio.id" :radio :parent-id="folder.id" />
      <li v-if="folder.radios.length === 0" class="empty">Dossier vide</li>
    </ul>
  </li>
</template>
