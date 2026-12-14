<script setup lang="ts">
import { storeToRefs } from 'pinia'
import AppIcon from '@/components/ui/AppIcon.vue'
import { createInitialPlaylist } from '@/domain/initialLibrary'
import { createPlaylist, duplicatePlaylist, type Playlist } from '@/domain/library'
import { mergePlaylist, radioCount, removePlaylist } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { useUiStore } from '@/stores/ui'

const { library, activePlaylist } = storeToRefs(useLibraryStore())
const dialogs = useDialogsStore()
const notices = useNoticesStore()
const ui = useUiStore()

const MAX_PLAYLISTS = 100
const plural = (n: number, word: string) => `${String(n)} ${word}${n > 1 ? 's' : ''}`

function full() {
  if (library.value.playlists.length < MAX_PLAYLISTS) return false
  notices.notify(`${String(MAX_PLAYLISTS)} playlists au plus.`, 'error')
  return true
}

function activate(playlist: Playlist) {
  library.value.activePlaylistId = playlist.id
  ui.closePanelIfCovering()
}

async function rename(playlist: Playlist) {
  const name = await dialogs.prompt({
    title: 'Renommer la playlist',
    label: 'Nom',
    value: playlist.name,
    confirmLabel: 'Renommer',
  })
  if (name) playlist.name = name
}

async function duplicate(playlist: Playlist) {
  if (full()) return
  const name = await dialogs.prompt({
    title: 'Dupliquer la playlist',
    label: 'Nom de la copie',
    value: `Copie de ${playlist.name}`.slice(0, 80),
    confirmLabel: 'Dupliquer',
  })
  if (name) library.value.playlists.push(duplicatePlaylist(playlist, name))
}

async function merge(playlist: Playlist) {
  const target = activePlaylist.value
  const ok = await dialogs.confirm({
    title: 'Ajouter à la playlist courante',
    message: `Ajouter à « ${target.name} » les radios de « ${playlist.name} » qu’elle n’a pas déjà ? « ${playlist.name} » reste inchangée.`,
    confirmLabel: 'Ajouter',
  })
  if (!ok) return
  const { added, skipped } = mergePlaylist(target, playlist)
  notices.notify(
    `${plural(added, 'radio')} ajoutée${added > 1 ? 's' : ''}` +
      (skipped ? `, ${plural(skipped, 'radio')} déjà présente${skipped > 1 ? 's' : ''}.` : '.'),
  )
}

async function remove(playlist: Playlist) {
  const ok = await dialogs.confirm({
    title: 'Supprimer la playlist',
    message: `Supprimer « ${playlist.name} » et ses ${plural(radioCount(playlist), 'radio')} ?`,
    confirmLabel: 'Supprimer',
    danger: true,
  })
  if (ok && removePlaylist(library.value, playlist.id)) {
    notices.notify(`Playlist « ${playlist.name} » supprimée.`)
  }
}

async function create() {
  if (full()) return
  const name = await dialogs.prompt({
    title: 'Nouvelle playlist',
    label: 'Nom',
    confirmLabel: 'Créer',
  })
  if (!name) return
  const playlist = createPlaylist(name)
  library.value.playlists.push(playlist)
  activate(playlist)
}

function reloadInitial() {
  if (full()) return
  const playlist = createInitialPlaylist()
  library.value.playlists.push(playlist)
  notices.notify('Liste initiale ajoutée aux playlists.')
}
</script>

<template>
  <section class="playlists-section" aria-label="Playlists">
    <ul class="playlists">
      <li
        v-for="playlist in library.playlists"
        :key="playlist.id"
        :class="{ active: playlist.id === activePlaylist.id }"
      >
        <div class="head">
          <strong>{{ playlist.name }}</strong>
          <span class="meta">
            {{ plural(radioCount(playlist), 'radio') }}
            <template v-if="playlist.id === activePlaylist.id"> · playlist courante</template>
          </span>
        </div>
        <div class="buttons">
          <button
            v-if="playlist.id !== activePlaylist.id"
            type="button"
            class="text-button primary"
            @click="activate(playlist)"
          >
            Afficher
          </button>
          <button type="button" class="text-button" @click="rename(playlist)">Renommer</button>
          <button type="button" class="text-button" @click="duplicate(playlist)">Dupliquer</button>
          <button
            v-if="playlist.id !== activePlaylist.id && radioCount(playlist) > 0"
            type="button"
            class="text-button"
            @click="merge(playlist)"
          >
            Ajouter à la courante
          </button>
          <button
            v-if="playlist.id !== activePlaylist.id"
            type="button"
            class="icon-button"
            :aria-label="`Supprimer ${playlist.name}`"
            title="Supprimer"
            @click="remove(playlist)"
          >
            <AppIcon name="trash" />
          </button>
        </div>
      </li>
    </ul>
    <div class="footer">
      <button type="button" class="text-button primary" @click="create">
        <AppIcon name="plus" /> Nouvelle playlist vide
      </button>
      <button type="button" class="text-button" @click="reloadInitial">
        Recharger la liste initiale
      </button>
    </div>
  </section>
</template>

<style scoped>
.playlists {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.playlists li {
  padding: 0.6rem 0.8rem;
  border: 1px solid color-mix(in oklch, currentColor 20%, transparent);
  border-radius: 0.6rem;
}

.playlists li.active {
  border-color: var(--player-title);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.75rem;
  margin-bottom: 0.5rem;
}

.meta {
  font-size: 0.85rem;
  opacity: 0.7;
}

.footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

:deep(.text-button) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
