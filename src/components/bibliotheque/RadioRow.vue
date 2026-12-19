<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, inject } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Id } from '@/domain/common'
import type { Radio } from '@/domain/library'
import { usePlayerStore } from '@/stores/player'
import { useUiStore } from '@/stores/ui'
import { readableTextColor, shadowFor } from '@/utils/color'
import { DND } from './dnd'
import RowInfo from './RowInfo.vue'
import { useRowSheet } from './useRowSheet'

const props = defineProps<{ radio: Radio; parentId: Id | null }>()

const player = usePlayerStore()
const { nowPlaying, state } = storeToRefs(player)
const ui = useUiStore()
const { reorganizing } = storeToRefs(ui)
const dnd = inject(DND)
const sheet = useRowSheet(() => props.radio.id)

const current = computed(() => nowPlaying.value?.id === props.radio.id)
const activity = computed(() => {
  if (!current.value) return null
  const { status } = state.value
  if (status === 'playing' || status === 'stopping') return 'playing'
  if (status === 'loading' || status === 'reconnecting') return 'loading'
  return 'idle'
})
const activityLabel = computed(
  () =>
    ({ playing: 'en écoute', loading: 'connexion en cours', idle: 'radio sélectionnée' })[
      activity.value ?? 'idle'
    ],
)
const drop = computed(() =>
  dnd?.indicator.value?.targetId === props.radio.id ? dnd.indicator.value.position : null,
)
const colors = computed(() => {
  const text = props.radio.nameColor ?? readableTextColor(props.radio.color)
  return { backgroundColor: props.radio.color, color: text, '--shadow-color': shadowFor(text) }
})

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
  event.preventDefault()
  dnd?.shift(props.radio.id, event.key === 'ArrowUp' ? -1 : 1)
}
</script>

<template>
  <li
    class="row"
    :class="[
      activity,
      {
        current,
        'bare-start': sheet.infoAt.value !== 'left',
        dragged: dnd?.dragging.value?.id === radio.id,
        [`drop-${drop}`]: drop,
      },
    ]"
    :style="colors"
    :data-id="radio.id"
    data-kind="radio"
    :data-parent="parentId ?? ''"
    v-on="sheet.listeners"
    @click.capture="sheet.onClickCapture"
  >
    <RowInfo
      v-if="sheet.infoAt.value === 'left'"
      :label="`Fiche de ${radio.name}`"
      @open="sheet.open"
    />
    <span v-if="current" class="eq" aria-hidden="true"><i /><i /><i /><i /></span>
    <button
      type="button"
      class="row-main"
      :aria-current="current ? 'true' : undefined"
      @click="player.toggle(radio)"
    >
      {{ radio.name }}
      <span v-if="current" class="visually-hidden">({{ activityLabel }})</span>
    </button>
    <RowInfo
      v-if="sheet.infoAt.value === 'right'"
      end
      :label="`Fiche de ${radio.name}`"
      @open="sheet.open"
    />
    <button
      v-if="reorganizing && dnd"
      type="button"
      class="grip"
      :aria-label="`Déplacer ${radio.name} (flèches haut et bas)`"
      @pointerdown="dnd.onPointerDown($event, radio.id, 'radio')"
      @keydown="onKeyDown"
    >
      <AppIcon name="grip" />
    </button>
  </li>
</template>
