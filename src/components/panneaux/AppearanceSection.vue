<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { FONTS, LEVELS, type FontName, type UiColors } from '@/domain/appearance'
import { useAppearanceStore } from '@/stores/appearance'

const { appearance } = storeToRefs(useAppearanceStore())

const COLORS: { key: keyof UiColors; label: string }[] = [
  { key: 'pageBg', label: 'Fond de la page' },
  { key: 'playerBg', label: 'Fond du player' },
  { key: 'playerFg', label: 'Boutons et textes du player' },
  { key: 'playerTitle', label: 'Titre et accents' },
  { key: 'playBg', label: 'Bouton Lecture' },
  { key: 'playFg', label: 'Icône Lecture' },
  { key: 'stopBg', label: 'Bouton Arrêt' },
  { key: 'stopFg', label: 'Icône Arrêt' },
]

const fonts = Object.entries(FONTS) as [FontName, string][]
const fontFamily = (font: FontName) => ({ fontFamily: `'${font}', system-ui, sans-serif` })
</script>

<template>
  <section class="appearance" aria-label="Apparence">
    <details open>
      <summary>Couleurs de l’interface</summary>
      <div class="colors">
        <label v-for="c in COLORS" :key="c.key" class="color">
          <input v-model="appearance.colors[c.key]" type="color" />
          {{ c.label }}
        </label>
      </div>
    </details>

    <details>
      <summary>Player</summary>
      <label class="field">
        Police du titre
        <select
          v-model="appearance.shape.player.font"
          :style="fontFamily(appearance.shape.player.font)"
        >
          <option v-for="[key, label] in fonts" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label class="level">
        <span>Taille du titre</span>
        <input
          v-model.number="appearance.shape.player.titleSize"
          type="range"
          :min="LEVELS.titleSize.min"
          :max="LEVELS.titleSize.max"
        />
      </label>
      <label class="switch">
        <input v-model="appearance.shape.player.titleBold" type="checkbox" role="switch" />
        Titre en gras
      </label>
      <label class="switch">
        <input v-model="appearance.shape.player.rounded" type="checkbox" role="switch" />
        Coins arrondis
      </label>
      <label class="switch">
        <input v-model="appearance.shape.player.gradient" type="checkbox" role="switch" />
        Dégradé
      </label>
      <label class="switch">
        <input v-model="appearance.shape.player.buttonsAtBottom" type="checkbox" role="switch" />
        Boutons Lecture et Arrêt en bas de l’écran
      </label>
      <label class="level">
        <span>Hauteur des boutons</span>
        <input
          v-model.number="appearance.shape.player.buttonHeight"
          type="range"
          :min="LEVELS.buttonHeight.min"
          :max="LEVELS.buttonHeight.max"
        />
      </label>
    </details>

    <details>
      <summary>Liste</summary>
      <label class="switch">
        <input v-model="appearance.shape.list.rounded" type="checkbox" role="switch" />
        Coins arrondis
      </label>
      <label class="switch">
        <input v-model="appearance.shape.list.gradient" type="checkbox" role="switch" />
        Dégradé
      </label>
      <label class="switch">
        <input v-model="appearance.shape.list.centered" type="checkbox" role="switch" />
        Noms centrés
      </label>
      <label class="level">
        <span>Espacement</span>
        <input
          v-model.number="appearance.shape.list.gap"
          type="range"
          :min="LEVELS.gap.min"
          :max="LEVELS.gap.max"
        />
      </label>
      <label class="level">
        <span>Hauteur des lignes</span>
        <input
          v-model.number="appearance.shape.list.rowHeight"
          type="range"
          :min="LEVELS.rowHeight.min"
          :max="LEVELS.rowHeight.max"
        />
      </label>
    </details>

    <details>
      <summary>Noms</summary>
      <label class="field">
        Police
        <select
          v-model="appearance.shape.names.font"
          :style="fontFamily(appearance.shape.names.font)"
        >
          <option v-for="[key, label] in fonts" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label class="level">
        <span>Taille</span>
        <input
          v-model.number="appearance.shape.names.size"
          type="range"
          :min="LEVELS.nameSize.min"
          :max="LEVELS.nameSize.max"
        />
      </label>
      <label class="switch">
        <input v-model="appearance.shape.names.bold" type="checkbox" role="switch" />
        Gras
      </label>
      <label class="switch">
        <input v-model="appearance.shape.names.shadow" type="checkbox" role="switch" />
        Ombre portée
      </label>
    </details>
  </section>
</template>

<style scoped>
details {
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

details > :not(summary) {
  margin-inline: 0.25rem;
}

details[open] {
  padding-bottom: 0.75rem;
}

summary {
  padding: 0.75rem 0.25rem;
  font-weight: 600;
  cursor: pointer;
}

.colors {
  display: grid;
  gap: 0.4rem;
}

.color {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.color input {
  width: 2.5rem;
  height: 1.75rem;
}

.switch {
  margin: 0.5rem 0;
  font-size: 0.9rem;
}

.level {
  display: grid;
  grid-template-columns: 1fr 9rem;
  align-items: center;
  gap: 0.75rem;
  margin: 0.5rem 0;
  font-size: 0.9rem;
}

.level input {
  accent-color: var(--player-title);
}
</style>
