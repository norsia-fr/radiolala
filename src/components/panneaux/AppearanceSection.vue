<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import ListColorsSection from './ListColorsSection.vue'
import ThemesSection from './ThemesSection.vue'
import { FONTS, type FontName, type Gradient, type UiColors } from '@/domain/appearance'
import { radiosOf } from '@/domain/library'
import { useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { fontStack, gradientImage } from '@/theming/appearance'

const { appearance } = storeToRefs(useAppearanceStore())
const { activePlaylist } = storeToRefs(useLibraryStore())
const shape = computed(() => appearance.value.shape)
const colors = computed(() => appearance.value.colors)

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

const fonts: Choice<FontName>[] = (Object.entries(FONTS) as [FontName, string][]).map(
  ([value, label]) => ({ value, label }),
)
const gradients: Choice<Gradient>[] = [
  { value: 'none', label: 'Sans dégradé' },
  { value: 'down', label: 'Dégradé vers le bas' },
  { value: 'up', label: 'Dégradé vers le haut' },
  { value: 'right', label: 'Dégradé vers la droite' },
  { value: 'left', label: 'Dégradé vers la gauche' },
]
const sizes: Choice<number>[] = ['Très petite', 'Petite', 'Moyenne', 'Grande', 'Très grande'].map(
  (label, i) => ({ value: i + 1, label }),
)
const heights: Choice<number>[] = ['Basse', 'Moyenne', 'Haute'].map((label, i) => ({
  value: i + 1,
  label,
}))
const gaps: Choice<number>[] = ['Aucun', 'Serré', 'Moyen', 'Large'].map((label, i) => ({
  value: i,
  label,
}))

/** échantillons dessinés dans les choix : on voit le résultat avant de choisir */
const SAMPLE_SIZES = [0.8, 1, 1.2, 1.45, 1.7]
const PILL_HEIGHTS = [0.55, 0.8, 1.05]
const GAP_PX = [0, 2, 4, 7]
const rowColor = computed(
  () => radiosOf(activePlaylist.value).next().value?.radio.color ?? '#0d6efd',
)

const swatch = (color: string, gradient: Gradient) => ({
  backgroundColor: color,
  backgroundImage: gradientImage(gradient),
})
const letter = (font: FontName, size: number) => ({
  fontFamily: fontStack(font),
  fontSize: `${String(SAMPLE_SIZES[size - 1] ?? 1)}rem`,
})
</script>

<template>
  <section class="appearance" aria-label="Apparence">
    <details open>
      <summary>Thèmes</summary>
      <ThemesSection />
    </details>

    <details>
      <summary>Couleurs des radios</summary>
      <ListColorsSection />
    </details>

    <details>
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
      <SegmentedChoice v-model="shape.player.font" label="Police du titre" :choices="fonts" grid>
        <template #default="{ choice }">
          <span class="font-sample" :style="{ fontFamily: fontStack(choice.value) }">
            {{ choice.label }}
          </span>
        </template>
      </SegmentedChoice>
      <SegmentedChoice v-model="shape.player.titleSize" label="Taille du titre" :choices="sizes">
        <template #default="{ choice }">
          <span class="letter" :style="letter(shape.player.font, choice.value)">A</span>
        </template>
      </SegmentedChoice>
      <SegmentedChoice v-model="shape.player.gradient" label="Dégradé" :choices="gradients">
        <template #default="{ choice }">
          <span class="swatch" :style="swatch(colors.playerBg, choice.value)"></span>
        </template>
      </SegmentedChoice>
      <SegmentedChoice
        v-model="shape.player.buttonHeight"
        label="Hauteur des boutons"
        :choices="heights"
      >
        <template #default="{ choice }">
          <span
            class="pill"
            :style="{
              height: `${String(PILL_HEIGHTS[choice.value - 1])}rem`,
              backgroundColor: colors.playBg,
            }"
          ></span>
        </template>
      </SegmentedChoice>
      <label class="switch setting">
        Titre en gras
        <input v-model="shape.player.titleBold" type="checkbox" role="switch" />
      </label>
      <label class="switch setting">
        Coins arrondis
        <input v-model="shape.player.rounded" type="checkbox" role="switch" />
      </label>
      <label class="switch setting">
        Boutons Lecture et Arrêt en bas de l’écran
        <input v-model="shape.player.buttonsAtBottom" type="checkbox" role="switch" />
      </label>
    </details>

    <details>
      <summary>Liste</summary>
      <SegmentedChoice v-model="shape.list.gradient" label="Dégradé" :choices="gradients">
        <template #default="{ choice }">
          <span class="swatch" :style="swatch(rowColor, choice.value)"></span>
        </template>
      </SegmentedChoice>
      <SegmentedChoice v-model="shape.list.rowHeight" label="Hauteur des lignes" :choices="heights">
        <template #default="{ choice }">
          <span
            class="pill wide"
            :style="{
              height: `${String(PILL_HEIGHTS[choice.value - 1])}rem`,
              backgroundColor: rowColor,
            }"
          ></span>
        </template>
      </SegmentedChoice>
      <SegmentedChoice v-model="shape.list.gap" label="Espacement" :choices="gaps">
        <template #default="{ choice }">
          <span class="stack" :style="{ gap: `${String(GAP_PX[choice.value])}px` }">
            <i :style="{ backgroundColor: rowColor }"></i>
            <i :style="{ backgroundColor: rowColor }"></i>
          </span>
        </template>
      </SegmentedChoice>
      <label class="switch setting">
        Coins arrondis
        <input v-model="shape.list.rounded" type="checkbox" role="switch" />
      </label>
      <label class="switch setting">
        Noms centrés
        <input v-model="shape.list.centered" type="checkbox" role="switch" />
      </label>
    </details>

    <details>
      <summary>Noms</summary>
      <SegmentedChoice v-model="shape.names.font" label="Police" :choices="fonts" grid>
        <template #default="{ choice }">
          <span class="font-sample" :style="{ fontFamily: fontStack(choice.value) }">
            {{ choice.label }}
          </span>
        </template>
      </SegmentedChoice>
      <SegmentedChoice v-model="shape.names.size" label="Taille" :choices="sizes">
        <template #default="{ choice }">
          <span class="letter" :style="letter(shape.names.font, choice.value)">A</span>
        </template>
      </SegmentedChoice>
      <label class="switch setting">
        Gras
        <input v-model="shape.names.bold" type="checkbox" role="switch" />
      </label>
      <label class="switch setting">
        Ombre portée
        <input v-model="shape.names.shadow" type="checkbox" role="switch" />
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

.setting {
  justify-content: space-between;
  gap: 1rem;
  margin: 0.7rem 0;
  font-size: 0.9rem;
}

.font-sample {
  overflow: hidden;
  font-size: 1rem;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.letter {
  line-height: 1;
}

.swatch {
  width: 100%;
  max-width: 2.6rem;
  height: 1.6rem;
  border-radius: 0.3rem;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15);
}

.pill {
  width: 1.8rem;
  border-radius: 999px;
}

.pill.wide {
  width: 2.4rem;
  border-radius: 0.2rem;
}

.stack {
  display: grid;
  width: 2.2rem;
}

.stack i {
  height: 0.45rem;
  border-radius: 0.15rem;
}
</style>
