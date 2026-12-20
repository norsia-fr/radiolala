<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onScopeDispose, ref } from 'vue'
import type { IconName } from '@/components/ui/AppIcon.vue'
import RangeSetting from '@/components/ui/RangeSetting.vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import ToggleChoice from '@/components/ui/ToggleChoice.vue'
import { FONTS, RANGES, type FontName, type Gradient, type InfoPosition } from '@/domain/appearance'
import { radiosOf } from '@/domain/library'
import { useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore, type AppearancePart, type StyleGroup } from '@/stores/ui'
import { fontStack, gradientImage } from '@/theming/appearance'
import ColorsSection from './ColorsSection.vue'
import StylesSection from './StylesSection.vue'

const { appearance } = storeToRefs(useAppearanceStore())
const { activePlaylist } = storeToRefs(useLibraryStore())
const { settings } = storeToRefs(useSettingsStore())
const { appearancePart: part, styleGroup: group } = storeToRefs(useUiStore())
const shape = computed(() => appearance.value.shape)
const colors = computed(() => appearance.value.colors)

const fonts: Choice<FontName>[] = (Object.entries(FONTS) as [FontName, string][]).map(
  ([value, label]) => ({ value, label }),
)
const parts: { value: AppearancePart; label: string; icon: IconName }[] = [
  { value: 'colors', label: 'Couleurs', icon: 'palette' },
  { value: 'style', label: 'Style', icon: 'shapes' },
  { value: 'display', label: 'Affichage', icon: 'layout' },
]
const groups: { value: StyleGroup; label: string }[] = [
  { value: 'player', label: 'Player' },
  { value: 'list', label: 'Liste' },
  { value: 'names', label: 'Noms' },
]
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
    <ToggleChoice v-model="part" label="Que modifier ?" :choices="parts" />

    <Transition name="reveal" mode="out-in">
      <ColorsSection v-if="part === 'colors'" />

      <div v-else-if="part === 'style'">
        <StylesSection />
        <ToggleChoice v-model="group" label="Retoucher le style" :choices="groups" small />

        <Transition name="reveal" mode="out-in">
          <div v-if="group === 'player'" class="group">
            <SegmentedChoice
              v-model="shape.player.font"
              label="Police du titre"
              :choices="fonts"
              grid
            >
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
            <label class="switch setting">
              Titre en gras
              <input v-model="shape.player.titleBold" type="checkbox" role="switch" />
            </label>
            <RangeSetting
              v-model="shape.player.titleGapAbove"
              label="Espace au-dessus du titre"
              v-bind="RANGES.titleGapAbove"
            />
            <Transition name="reveal">
              <RangeSetting
                v-if="!shape.player.buttonsAtBottom"
                v-model="shape.player.titleGap"
                label="Espace sous le titre"
                v-bind="RANGES.titleGap"
              />
            </Transition>
            <RangeSetting
              v-model="shape.player.buttonHeight"
              label="Hauteur des boutons"
              v-bind="RANGES.buttonHeight"
            />
            <RangeSetting
              v-model="shape.player.radius"
              label="Coins arrondis"
              v-bind="RANGES.playerRadius"
            />
            <SegmentedChoice v-model="shape.player.gradient" label="Dégradé" :choices="gradients">
              <template #default="{ choice }">
                <span class="swatch" :style="swatch(colors.playerBg, choice.value)"></span>
              </template>
            </SegmentedChoice>
          </div>

          <div v-else-if="group === 'list'" class="group">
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
            <SegmentedChoice v-model="shape.list.gradient" label="Dégradé" :choices="gradients">
              <template #default="{ choice }">
                <span class="swatch" :style="swatch(rowColor, choice.value)"></span>
              </template>
            </SegmentedChoice>
            <label class="switch setting">
              Noms centrés
              <input v-model="shape.list.centered" type="checkbox" role="switch" />
            </label>
          </div>

          <div v-else-if="group === 'names'" class="group">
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
          </div>
        </Transition>
      </div>

      <div v-else-if="part === 'display'" class="group">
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
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.group {
  margin-inline: 0.25rem;
  padding-bottom: 0.75rem;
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
