<script setup lang="ts">
import { storeToRefs } from 'pinia'
import AppIcon from '@/components/ui/AppIcon.vue'
import { sortPlaylist, type SortKey } from '@/domain/libraryOps'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

const { activePlaylist } = storeToRefs(useLibraryStore())
const ui = useUiStore()
const { reorganizing } = storeToRefs(ui)
const notices = useNoticesStore()
const { settings } = storeToRefs(useSettingsStore())

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'nom' },
  { key: 'country', label: 'pays' },
  { key: 'language', label: 'langue' },
  { key: 'genre', label: 'genre' },
]

function reorganize() {
  reorganizing.value = !reorganizing.value
  if (reorganizing.value) ui.closePanelIfCovering()
}

function sort({ key, label }: (typeof SORTS)[number]) {
  sortPlaylist(activePlaylist.value, key)
  notices.notify(`« ${activePlaylist.value.name} » triée par ${label}.`)
}
</script>

<template>
  <section class="order-section" aria-label="Ordre">
    <template v-if="!settings.listHidden">
      <h3>À la main</h3>
      <button
        type="button"
        class="text-button"
        :class="{ primary: reorganizing }"
        :aria-pressed="reorganizing"
        @click="reorganize"
      >
        <AppIcon :name="reorganizing ? 'close' : 'move'" />
        {{ reorganizing ? 'Terminer la réorganisation' : 'Réorganiser la liste' }}
      </button>
    </template>

    <h3>Trier</h3>
    <p class="note">
      Les dossiers passent en premier, les radios de chaque dossier y sont triées. L’ordre actuel de
      « {{ activePlaylist.name }} » est remplacé.
    </p>
    <div class="sorts">
      <button
        v-for="option in SORTS"
        :key="option.key"
        type="button"
        class="text-button"
        @click="sort(option)"
      >
        Par {{ option.label }}
      </button>
    </div>
  </section>
</template>

<style scoped>
h3 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
}

h3:not(:first-child) {
  margin-top: 1.5rem;
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.note {
  margin: 0 0 0.75rem;
  font-size: 0.9rem;
  opacity: 0.8;
}

.sorts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}
</style>
