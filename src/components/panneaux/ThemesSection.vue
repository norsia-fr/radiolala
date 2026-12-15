<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { CustomTheme } from '@/domain/appearance'
import { BUILTIN_THEMES } from '@/data/themes'
import { sameLook, useAppearanceStore, type ThemeLike } from '@/stores/appearance'
import { useDialogsStore } from '@/stores/dialogs'
import { fontStack, gradientImage } from '@/theming/appearance'

const store = useAppearanceStore()
const { appearance } = storeToRefs(store)
const dialogs = useDialogsStore()

const isCurrent = (theme: ThemeLike) => sameLook(theme, appearance.value)
/** enregistrer n'a de sens que si l'apparence actuelle n'est pas déjà un thème */
const canSave = computed(
  () => ![...BUILTIN_THEMES, ...appearance.value.themes].some((theme) => isCurrent(theme)),
)

const preview = (theme: ThemeLike) => ({ backgroundColor: theme.colors.pageBg })
const player = (theme: ThemeLike) => ({
  backgroundColor: theme.colors.playerBg,
  backgroundImage: gradientImage(theme.shape.player.gradient),
  borderRadius: theme.shape.player.rounded ? '0 0 0.35rem 0.35rem' : '0',
})
const title = (theme: ThemeLike) => ({
  color: theme.colors.playerTitle,
  fontFamily: fontStack(theme.shape.player.font),
  fontWeight: theme.shape.player.titleBold ? 700 : 400,
})
const row = (theme: ThemeLike, color: string) => ({
  backgroundColor: color,
  backgroundImage: gradientImage(theme.shape.list.gradient),
  borderRadius: theme.shape.list.rounded ? '0.2rem' : '0',
})

async function save() {
  const name = await dialogs.prompt({
    title: 'Enregistrer le thème',
    message: 'Couleurs de l’interface, forme et couleurs actuelles des radios.',
    label: 'Nom du thème',
    confirmLabel: 'Enregistrer',
    maxLength: 60,
  })
  if (!name) return
  const theme = store.saveTheme(name)
  await nextTick()
  document.getElementById(`theme-${theme.id}`)?.focus()
}

async function rename(theme: CustomTheme) {
  const name = await dialogs.prompt({
    title: 'Renommer le thème',
    label: 'Nom du thème',
    value: theme.name,
    confirmLabel: 'Renommer',
    maxLength: 60,
  })
  if (name) store.rename('themes', theme.id, name)
}

async function remove(theme: CustomTheme) {
  const ok = await dialogs.confirm({
    title: 'Supprimer le thème',
    message: `Le thème « ${theme.name} » sera supprimé. L’apparence actuelle ne change pas.`,
    confirmLabel: 'Supprimer',
    danger: true,
  })
  if (ok) store.remove('themes', theme.id)
}
</script>

<template>
  <div class="themes">
    <ul class="grid">
      <li
        v-for="theme in [...BUILTIN_THEMES, ...appearance.themes]"
        :key="'id' in theme ? theme.id : theme.key"
      >
        <button
          :id="'id' in theme ? `theme-${theme.id}` : undefined"
          type="button"
          class="theme"
          :aria-pressed="isCurrent(theme)"
          :aria-label="`Thème ${theme.name}`"
          @click="store.applyTheme(theme)"
        >
          <span class="preview" :style="preview(theme)" aria-hidden="true">
            <span class="mini-player" :style="player(theme)">
              <span class="mini-title" :style="title(theme)">Aa</span>
              <span class="mini-play" :style="{ backgroundColor: theme.colors.playBg }"></span>
            </span>
            <span class="mini-rows">
              <i
                v-for="(color, i) in theme.palette.slice(0, 3)"
                :key="i"
                :style="row(theme, color)"
              ></i>
            </span>
          </span>
          <span class="name">{{ theme.name }}</span>
        </button>
        <span v-if="'id' in theme" class="actions">
          <button
            type="button"
            class="icon-button"
            :aria-label="`Renommer le thème ${theme.name}`"
            title="Renommer"
            @click="rename(theme)"
          >
            <AppIcon name="edit" />
          </button>
          <button
            type="button"
            class="icon-button"
            :aria-label="`Supprimer le thème ${theme.name}`"
            title="Supprimer"
            @click="remove(theme)"
          >
            <AppIcon name="trash" />
          </button>
        </span>
      </li>
    </ul>
    <div class="buttons">
      <button type="button" class="text-button" @click="store.randomTheme()">
        <AppIcon name="dice" /> Au hasard
      </button>
      <button v-if="canSave" type="button" class="text-button" @click="save">
        <AppIcon name="plus" /> Enregistrer l’apparence actuelle
      </button>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  align-content: start;
  gap: 0.2rem;
}

.theme {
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

.theme:hover {
  background: color-mix(in oklch, currentColor 10%, transparent);
}

.theme[aria-pressed='true'] {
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

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.buttons .text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
