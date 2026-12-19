<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Shape, UiColors } from '@/domain/appearance'
import { fontStack, gradientImage } from '@/theming/appearance'

/** carte d'une palette ou d'un style, avec un aperçu dessiné du résultat */
const props = defineProps<{
  name: string
  /** « Couleurs » ou « Style », pour les libellés */
  kind: string
  colors: UiColors
  shape: Shape
  radios: readonly string[]
  current: boolean
  cardId?: string
  custom?: boolean
}>()
defineEmits<{ choose: []; rename: []; remove: [] }>()

/** l'aperçu est environ quatre fois plus petit que la page */
const mini = (px: number) => `${String(px / 4)}px`

const player = () => ({
  backgroundColor: props.colors.playerBg,
  backgroundImage: gradientImage(props.shape.player.gradient),
  borderRadius: `0 0 ${mini(props.shape.player.radius)} ${mini(props.shape.player.radius)}`,
})
const title = () => ({
  color: props.colors.playerTitle,
  fontFamily: fontStack(props.shape.player.font),
  fontWeight: props.shape.player.titleBold ? 700 : 400,
})
const row = (color: string) => ({
  backgroundColor: color,
  backgroundImage: gradientImage(props.shape.list.gradient),
  borderRadius: mini(props.shape.list.radius),
})
</script>

<template>
  <li class="card">
    <button
      :id="cardId"
      type="button"
      class="preset"
      :aria-pressed="current"
      :aria-label="`${kind} ${name}`"
      @click="$emit('choose')"
    >
      <span class="preview" :style="{ backgroundColor: colors.pageBg }" aria-hidden="true">
        <span class="mini-player" :style="player()">
          <span class="mini-title" :style="title()">Aa</span>
          <span class="mini-play" :style="{ backgroundColor: colors.playBg }"></span>
        </span>
        <span class="mini-rows">
          <i v-for="(color, i) in radios.slice(0, 3)" :key="i" :style="row(color)"></i>
        </span>
      </span>
      <span class="name">{{ name }}</span>
    </button>
    <span v-if="custom" class="actions">
      <button
        type="button"
        class="icon-button"
        :aria-label="`Renommer ${kind.toLowerCase()} ${name}`"
        title="Renommer"
        @click="$emit('rename')"
      >
        <AppIcon name="edit" />
      </button>
      <button
        type="button"
        class="icon-button"
        :aria-label="`Supprimer ${kind.toLowerCase()} ${name}`"
        title="Supprimer"
        @click="$emit('remove')"
      >
        <AppIcon name="trash" />
      </button>
    </span>
  </li>
</template>

<style scoped>
.card {
  display: grid;
  align-content: start;
  gap: 0.2rem;
}

.preset {
  display: grid;
  gap: 0.35rem;
  padding: 0.3rem;
  border: 2px solid color-mix(in oklch, currentColor 18%, transparent);
  border-radius: 0.6rem;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.preset:hover {
  background: color-mix(in oklch, currentColor 10%, transparent);
}

.preset[aria-pressed='true'] {
  border-color: var(--player-title);
  background: color-mix(in oklch, var(--player-title) 15%, transparent);
}

.preview {
  display: grid;
  gap: 0.25rem;
  height: 4.6rem;
  padding: 0 0.4rem 0.4rem;
  overflow: hidden;
  border-radius: 0.35rem;
  box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.3);
}

.mini-player {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem;
  padding: 0.25rem 0.35rem;
}

.mini-title {
  font-size: 0.95rem;
  line-height: 1.1;
}

.mini-play {
  width: 1.4rem;
  height: 0.6rem;
  border-radius: 999px;
}

.mini-rows {
  display: grid;
  gap: 0.15rem;
}

.mini-rows i {
  height: 0.45rem;
}

.name {
  overflow: hidden;
  font-size: 0.85rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  display: flex;
  justify-content: center;
  gap: 0.25rem;
  font-size: 0.9rem;
}
</style>
