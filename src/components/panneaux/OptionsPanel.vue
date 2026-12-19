<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref } from 'vue'
import changelog from '@/assets/nouveautes.md?raw'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import ChangelogDialog from '@/components/ui/ChangelogDialog.vue'
import HelpDialog from '@/components/ui/HelpDialog.vue'
import { parseChangelog } from '@/domain/changelog'
import { useAppStore } from '@/stores/app'
import { useEditsStore } from '@/stores/edits'
import { useLibraryStore } from '@/stores/library'
import { useUiStore, type OptionsTab } from '@/stores/ui'
import AddSection from './AddSection.vue'
import AppearanceSection from './AppearanceSection.vue'
import DataSection from './DataSection.vue'
import OrderSection from './OrderSection.vue'
import PlaylistsSection from './PlaylistsSection.vue'
import SidePanel from './SidePanel.vue'

const ui = useUiStore()
const { panel, optionsTab } = storeToRefs(ui)
const { canReorder } = storeToRefs(useLibraryStore())
const app = useAppStore()
const { needRefresh, installMode } = storeToRefs(app)
const shown = ref<'help' | 'changelog' | 'ios' | null>(null)
const releases = computed(() => (shown.value === 'changelog' ? parseChangelog(changelog) : []))

function install() {
  if (installMode.value === 'ios') shown.value = 'ios'
  else void app.install()
}
const edits = useEditsStore()
const { canUndo, canRedo } = storeToRefs(edits)

/** Ctrl+Z / Ctrl+Maj+Z (ou Ctrl+Y) dans le panneau, sauf dans un champ texte qui a les siens */
function onKey(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  const target = event.target
  if (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && !['color', 'radio', 'checkbox'].includes(target.type))
  ) {
    return
  }
  const key = event.key.toLowerCase()
  if (key === 'z' && !event.shiftKey) edits.undo()
  else if (key === 'y' || (key === 'z' && event.shiftKey)) edits.redo()
  else return
  event.preventDefault()
}

const TABS: { key: OptionsTab; label: string; icon: IconName }[] = [
  { key: 'add', label: 'Ajouter', icon: 'plus' },
  { key: 'playlists', label: 'Playlists', icon: 'list' },
  { key: 'order', label: 'Ordre', icon: 'sort' },
  { key: 'appearance', label: 'Apparence', icon: 'brush' },
  { key: 'data', label: 'Données', icon: 'data' },
]

const tabs = computed(() => TABS.filter((tab) => tab.key !== 'order' || canReorder.value))
const active = computed(() =>
  tabs.value.some((tab) => tab.key === optionsTab.value) ? optionsTab.value : 'add',
)

async function onTabKey(event: KeyboardEvent) {
  const keys: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }
  const offset = keys[event.key]
  if (offset === undefined) return
  event.preventDefault()
  const index = tabs.value.findIndex((tab) => tab.key === active.value)
  const next = tabs.value[(index + offset + tabs.value.length) % tabs.value.length]
  if (!next) return
  optionsTab.value = next.key
  await nextTick()
  document.getElementById(`options-tab-${next.key}`)?.focus()
}
</script>

<template>
  <SidePanel
    data-undo-zone
    side="left"
    title="Options"
    :open="panel === 'options'"
    @close="panel = null"
    @keydown="onKey"
  >
    <template #actions>
      <template v-if="canUndo || canRedo">
        <button
          type="button"
          class="icon-button"
          :class="{ unavailable: !canUndo }"
          aria-label="Annuler"
          title="Annuler"
          @click="edits.undo()"
        >
          <AppIcon name="undo" />
        </button>
        <button
          type="button"
          class="icon-button"
          :class="{ unavailable: !canRedo }"
          aria-label="Rétablir"
          title="Rétablir"
          @click="edits.redo()"
        >
          <AppIcon name="redo" />
        </button>
      </template>
    </template>
    <template #nav>
      <nav class="tabs" role="tablist" aria-label="Rubriques" @keydown="onTabKey">
        <button
          v-for="tab in tabs"
          :id="`options-tab-${tab.key}`"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="tab.key === active"
          aria-controls="options-tabpanel"
          :tabindex="tab.key === active ? 0 : -1"
          @click="optionsTab = tab.key"
        >
          <AppIcon :name="tab.icon" />
          <span>{{ tab.label }}</span>
        </button>
      </nav>
    </template>

    <div id="options-tabpanel" role="tabpanel" :aria-labelledby="`options-tab-${active}`">
      <AddSection v-if="active === 'add'" />
      <PlaylistsSection v-else-if="active === 'playlists'" />
      <OrderSection v-else-if="active === 'order'" />
      <AppearanceSection v-else-if="active === 'appearance'" />
      <DataSection v-else />
    </div>

    <template #footer>
      <div class="app-info">
        <span class="about">
          <button type="button" class="link-button" @click="shown = 'help'">Aide</button>
          <button
            type="button"
            class="link-button"
            title="Toutes les nouveautés"
            @click="shown = 'changelog'"
          >
            Radiolala {{ app.version }}
          </button>
        </span>
        <button v-if="needRefresh" type="button" class="text-button primary" @click="app.update()">
          Mettre à jour l’application
        </button>
        <button v-else-if="installMode" type="button" class="text-button" @click="install">
          Installer l’application
        </button>
      </div>
      <HelpDialog v-if="shown === 'help'" @close="shown = null" />
      <ChangelogDialog
        v-if="shown === 'changelog'"
        title="Nouveautés"
        :releases
        @close="shown = null"
      />
      <AppDialog v-if="shown === 'ios'" title="Installer Radiolala" @close="shown = null">
        <p>
          Dans Safari, touchez le bouton <strong>Partager</strong> (le carré avec une flèche), puis
          <strong>Sur l’écran d’accueil</strong>.
        </p>
        <p>Radiolala s’ouvrira alors comme une application, en plein écran.</p>
      </AppDialog>
    </template>
  </SidePanel>
</template>

<style scoped>
/* la flèche inutile s'efface sans décaler l'autre */
.unavailable {
  visibility: hidden;
}

.tabs {
  display: flex;
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

.tabs button {
  display: grid;
  flex: 1;
  justify-items: center;
  gap: 0.2rem;
  padding: 0.6rem 0.25rem 0.5rem;
  border: 0;
  border-bottom: 3px solid transparent;
  background: transparent;
  color: inherit;
  font-size: 0.8rem;
  opacity: 0.7;
  cursor: pointer;
}

.tabs button :deep(svg) {
  font-size: 1.4rem;
}

.tabs button[aria-selected='true'] {
  border-bottom-color: var(--player-title);
  opacity: 1;
}

@media (hover: hover) {
  .tabs button:hover {
    background: color-mix(in oklch, currentColor 10%, transparent);
    opacity: 1;
  }
}

.about {
  display: flex;
  gap: 1rem;
}

.link-button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.app-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  opacity: 0.8;
}
</style>
