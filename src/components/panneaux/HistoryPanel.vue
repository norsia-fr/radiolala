<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onScopeDispose, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { HistoryEntry } from '@/domain/history'
import { addRadio } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useHistoryStore } from '@/stores/history'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { usePlayerStore } from '@/stores/player'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'
import { formatListening, formatRelative } from '@/utils/format'
import { useNow } from '@/utils/useNow'
import SidePanel from './SidePanel.vue'

const ui = useUiStore()
const { panel } = storeToRefs(ui)
const historyStore = useHistoryStore()
const { history, total } = storeToRefs(historyStore)
const { settings } = storeToRefs(useSettingsStore())
const libraryStore = useLibraryStore()
const player = usePlayerStore()
const { nowPlaying, isActive } = storeToRefs(player)
const dialogs = useDialogsStore()
const notices = useNoticesStore()
const now = useNow(30_000)

const playing = (entry: HistoryEntry) =>
  isActive.value && nowPlaying.value?.streamUrl === entry.radio.streamUrl

/** « il y a 5 min · 1 h 05 min d'écoute » */
function meta(entry: HistoryEntry) {
  const listened = formatListening(entry.listenedSeconds)
  const when = formatRelative(entry.playedAt, now.value)
  return listened ? `${when} · ${listened} d’écoute` : when
}

function listen(entry: HistoryEntry) {
  if (playing(entry)) player.stop()
  else player.playExternal(entry.radio)
}

function add(entry: HistoryEntry) {
  const playlist = libraryStore.activePlaylist
  addRadio(playlist, entry.radio)
  notices.notify(`« ${entry.radio.name} » ajoutée à « ${playlist.name} ».`)
}

/** suppression en deux temps : le premier clic arme le bouton pendant 3 s */
const armed = ref<string | null>(null)
let disarm: ReturnType<typeof setTimeout> | undefined
onScopeDispose(() => {
  clearTimeout(disarm)
})

function remove(entry: HistoryEntry) {
  clearTimeout(disarm)
  if (armed.value === entry.radio.streamUrl) {
    armed.value = null
    historyStore.remove(entry.radio.streamUrl)
    return
  }
  armed.value = entry.radio.streamUrl
  disarm = setTimeout(() => {
    armed.value = null
  }, 3000)
}

async function clearAll() {
  const ok = await dialogs.confirm({
    title: 'Vider l’historique',
    message: `Effacer les ${String(history.value.length)} radios de l’historique ?`,
    confirmLabel: 'Vider',
    danger: true,
  })
  if (ok) historyStore.clear()
}
</script>

<template>
  <SidePanel side="right" title="Historique" :open="panel === 'history'" @close="panel = null">
    <p v-if="history.length === 0" class="empty">
      <AppIcon name="history" />
      {{
        settings.historyEnabled
          ? 'Les radios que vous écoutez apparaîtront ici.'
          : 'L’historique n’est pas enregistré.'
      }}
    </p>
    <p v-if="formatListening(total)" class="total">
      Temps d’écoute total : <strong>{{ formatListening(total) }}</strong>
    </p>
    <ul v-if="history.length" class="entries">
      <li
        v-for="entry in history"
        :key="entry.radio.streamUrl"
        :class="{ playing: playing(entry) }"
      >
        <button
          type="button"
          class="listen"
          :aria-label="`${playing(entry) ? 'Arrêter' : 'Écouter'} ${entry.radio.name}`"
          @click="listen(entry)"
        >
          <AppIcon :name="playing(entry) ? 'stop' : 'play'" />
          <span class="text">
            <span class="name">{{ entry.radio.name }}</span>
            <span class="when">{{ meta(entry) }}</span>
          </span>
        </button>
        <button
          v-if="!libraryStore.inActivePlaylist(entry.radio.streamUrl)"
          type="button"
          class="icon-button"
          :aria-label="`Ajouter ${entry.radio.name} à la playlist ${libraryStore.activePlaylist.name}`"
          :title="`Ajouter à « ${libraryStore.activePlaylist.name} »`"
          @click="add(entry)"
        >
          <AppIcon name="plus" />
        </button>
        <button
          type="button"
          class="icon-button remove"
          :class="{ armed: armed === entry.radio.streamUrl }"
          :aria-label="
            armed === entry.radio.streamUrl
              ? `Confirmer la suppression de ${entry.radio.name}`
              : `Retirer ${entry.radio.name} de l’historique`
          "
          :title="armed === entry.radio.streamUrl ? 'Cliquer à nouveau pour confirmer' : 'Retirer'"
          @click="remove(entry)"
        >
          <AppIcon :name="armed === entry.radio.streamUrl ? 'trash' : 'close'" />
        </button>
      </li>
    </ul>

    <template #footer>
      <div class="footer">
        <label class="switch">
          <input v-model="settings.historyEnabled" type="checkbox" role="switch" />
          Enregistrer l’historique
        </label>
        <button
          v-if="history.length > 0"
          type="button"
          class="text-button danger"
          @click="clearAll"
        >
          Vider
        </button>
      </div>
    </template>
  </SidePanel>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin: 2rem 0;
  text-align: center;
  opacity: 0.7;
}

.empty :deep(svg) {
  font-size: 2.5rem;
}

.total {
  margin: 0 0 0.75rem;
  font-size: 0.9rem;
}

.total strong {
  color: var(--player-title);
}

.entries {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.entries li {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 0.5rem;
}

.entries li.playing {
  background: color-mix(in oklch, var(--player-title) 18%, transparent);
}

.listen {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  padding: 0.4rem 0.5rem;
  border: 0;
  border-radius: 0.5rem;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) {
  .listen:hover {
    background: color-mix(in oklch, currentColor 12%, transparent);
  }
}

.text {
  display: grid;
  min-width: 0;
}

.name {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.when {
  font-size: 0.8rem;
  opacity: 0.7;
}

.remove.armed {
  background: var(--stop-bg);
  color: var(--stop-fg);
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.switch {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}
</style>
