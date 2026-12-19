<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onScopeDispose, ref, useId } from 'vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import { FONTS, LEVELS, type FontName, type Gradient, type InfoPosition } from '@/domain/appearance'
import { radiosOf } from '@/domain/library'
import { useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { useSettingsStore } from '@/stores/settings'
import { fontStack, gradientImage } from '@/theming/appearance'
import ColorsSection from './ColorsSection.vue'
import StylesSection from './StylesSection.vue'

const { appearance } = storeToRefs(useAppearanceStore())
const { activePlaylist } = storeToRefs(useLibraryStore())
const { settings } = storeToRefs(useSettingsStore())
const titleGapId = useId()
const shape = computed(() => appearance.value.shape)
const colors = computed(() => appearance.value.colors)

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
const spacings: Choice<number>[] = ['Normal', 'Léger', 'Moyen', 'Large'].map((label, i) => ({
  value: i,
  label,
}))
const infoPositions: Choice<InfoPosition>[] = [
  { value: 'left', label: 'À gauche' },
  { value: 'right', label: 'À droite' },
  { value: 'hidden', label: 'Masqué' },
]

/** « pleine largeur » ne change rien sur un écran plus étroit que la colonne */
const wide = window.matchMedia('(min-width: 36rem)')
const isWide = ref(wide.matches)
const onWide = (event: MediaQueryListEvent) => (isWide.value = event.matches)
wide.addEventListener('change', onWide)
onScopeDispose(() => {
  wide.removeEventListener('change', onWide)
})

const gaps: Choice<number>[] = ['Aucun', 'Serré', 'Moyen', 'Large'].map((label, i) => ({
  value: i,
  label,
}))

/** échantillons dessinés dans les choix : on voit le résultat avant de choisir */
const SAMPLE_SIZES = [0.8, 1, 1.2, 1.45, 1.7]
const SAMPLE_SPACINGS = [0, 0.06, 0.12, 0.22]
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
      <summary>Couleurs</summary>
      <ColorsSection />
    </details>

    <details>
      <summary>Style</summary>
      <StylesSection />
      <details class="sub">
        <summary>Retoucher le style</summary>
        <h4>Player</h4>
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
        <div v-if="!shape.player.buttonsAtBottom" class="range">
          <label :for="titleGapId">Espace sous le titre</label>
          <output :for="titleGapId">{{ shape.player.titleGap }} px</output>
          <input
            :id="titleGapId"
            v-model.number="shape.player.titleGap"
            type="range"
            :min="LEVELS.titleGap.min"
            :max="LEVELS.titleGap.max"
            step="1"
          />
        </div>
        <label class="switch setting">
          Titre en gras
          <input v-model="shape.player.titleBold" type="checkbox" role="switch" />
        </label>
        <label class="switch setting">
          Coins arrondis
          <input v-model="shape.player.rounded" type="checkbox" role="switch" />
        </label>

        <h4>Liste</h4>
        <SegmentedChoice v-model="shape.list.gradient" label="Dégradé" :choices="gradients">
          <template #default="{ choice }">
            <span class="swatch" :style="swatch(rowColor, choice.value)"></span>
          </template>
        </SegmentedChoice>
        <SegmentedChoice
          v-model="shape.list.rowHeight"
          label="Hauteur des lignes"
          :choices="heights"
        >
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

        <h4>Noms</h4>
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
        <SegmentedChoice
          v-model="shape.names.letterSpacing"
          label="Interlettrage"
          :choices="spacings"
        >
          <template #default="{ choice }">
            <span
              class="spacing"
              :style="{
                fontFamily: fontStack(shape.names.font),
                letterSpacing: `${String(SAMPLE_SPACINGS[choice.value])}em`,
              }"
              >Abc</span
            >
          </template>
        </SegmentedChoice>
        <label class="switch setting">
          Radios en gras
          <input v-model="shape.names.bold" type="checkbox" role="switch" />
        </label>
        <label class="switch setting">
          Dossiers en gras
          <input v-model="shape.names.folderBold" type="checkbox" role="switch" />
        </label>
        <label class="switch setting">
          Ombre portée
          <input v-model="shape.names.shadow" type="checkbox" role="switch" />
        </label>
      </details>
    </details>

    <details>
      <summary>Affichage</summary>
      <SegmentedChoice
        v-model="shape.list.info"
        label="Bouton « i » des fiches"
        :choices="infoPositions"
      />
      <label class="switch setting">
        Boutons Lecture et Arrêt en bas de l’écran
        <input v-model="shape.player.buttonsAtBottom" type="checkbox" role="switch" />
      </label>
      <label v-if="isWide" class="switch setting">
        Player et liste sur toute la largeur
        <input v-model="shape.list.fullWidth" type="checkbox" role="switch" />
      </label>
      <label class="switch setting">
        Masquer la liste (seul le player reste)
        <input v-model="settings.listHidden" type="checkbox" role="switch" />
      </label>
    </details>
  </section>
</template>

<style scoped>
details {
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

h4 {
  margin: 1rem 0 0.25rem;
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.75;
}

.sub {
  border-bottom: 0;
}

.sub > summary {
  font-size: 0.95rem;
  font-weight: 400;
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

.spacing {
  font-size: 0.95rem;
}

.range {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.3rem 1rem;
  margin: 0.7rem 0;
  font-size: 0.9rem;
}

.range input {
  grid-column: 1 / -1;
  width: 100%;
  accent-color: var(--player-title);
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
