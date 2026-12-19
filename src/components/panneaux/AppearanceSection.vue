<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onScopeDispose, ref } from 'vue'
import RangeSetting from '@/components/ui/RangeSetting.vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import { FONTS, RANGES, type FontName, type Gradient, type InfoPosition } from '@/domain/appearance'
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

const rowColor = computed(
  () => radiosOf(activePlaylist.value).next().value?.radio.color ?? '#0d6efd',
)

const swatch = (color: string, gradient: Gradient) => ({
  backgroundColor: color,
  backgroundImage: gradientImage(gradient),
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
        <RangeSetting
          v-model="shape.player.titleSize"
          label="Taille du titre"
          v-bind="RANGES.titleSize"
        />
        <SegmentedChoice v-model="shape.player.gradient" label="Dégradé" :choices="gradients">
          <template #default="{ choice }">
            <span class="swatch" :style="swatch(colors.playerBg, choice.value)"></span>
          </template>
        </SegmentedChoice>
        <RangeSetting
          v-model="shape.player.buttonHeight"
          label="Hauteur des boutons"
          v-bind="RANGES.buttonHeight"
        />
        <RangeSetting
          v-model="shape.player.titleGapAbove"
          label="Espace au-dessus du titre"
          v-bind="RANGES.titleGapAbove"
        />
        <RangeSetting
          v-if="!shape.player.buttonsAtBottom"
          v-model="shape.player.titleGap"
          label="Espace sous le titre"
          v-bind="RANGES.titleGap"
        />
        <label class="switch setting">
          Titre en gras
          <input v-model="shape.player.titleBold" type="checkbox" role="switch" />
        </label>
        <RangeSetting
          v-model="shape.player.radius"
          label="Coins arrondis"
          v-bind="RANGES.playerRadius"
        />

        <h4>Liste</h4>
        <SegmentedChoice v-model="shape.list.gradient" label="Dégradé" :choices="gradients">
          <template #default="{ choice }">
            <span class="swatch" :style="swatch(rowColor, choice.value)"></span>
          </template>
        </SegmentedChoice>
        <RangeSetting
          v-model="shape.list.rowHeight"
          label="Hauteur des lignes"
          v-bind="RANGES.rowHeight"
        />
        <RangeSetting v-model="shape.list.gap" label="Espacement" v-bind="RANGES.gap" />
        <RangeSetting
          v-model="shape.list.radius"
          label="Coins arrondis"
          v-bind="RANGES.listRadius"
        />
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
        <RangeSetting v-model="shape.names.size" label="Taille" v-bind="RANGES.nameSize" />
        <RangeSetting
          v-model="shape.names.letterSpacing"
          label="Interlettrage"
          v-bind="RANGES.letterSpacing"
        />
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

.swatch {
  width: 100%;
  max-width: 2.6rem;
  height: 1.6rem;
  border-radius: 0.3rem;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15);
}
</style>
