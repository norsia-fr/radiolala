<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { nameSchema, type Id } from '@/domain/common'
import { createInitialPlaylist, isInitialPlaylist } from '@/domain/initialLibrary'
import {
  createPlaylist,
  duplicatePlaylist,
  freeName,
  MAX_PLAYLISTS,
  type Playlist,
} from '@/domain/library'
import { mergePlaylist, radioCount, removePlaylist } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

const { library, activePlaylist } = storeToRefs(useLibraryStore())
const dialogs = useDialogsStore()
const notices = useNoticesStore()
const ui = useUiStore()
const { reorganizing, shownPlaylist } = storeToRefs(ui)
const { settings } = storeToRefs(useSettingsStore())

/** plusieurs éléments, ou un dossier de plusieurs radios : il y a quelque chose à ordonner */
const canReorder = computed(
  () =>
    !settings.value.listHidden &&
    (shownPlaylist.value.items.length > 1 ||
      shownPlaylist.value.items.some((item) => item.kind === 'folder' && item.radios.length > 1)),
)

function reorganize() {
  reorganizing.value = !reorganizing.value
  if (reorganizing.value) ui.closePanelIfCovering()
}

const plural = (n: number, word: string) => `${String(n)} ${word}${n > 1 ? 's' : ''}`

/** au maximum de playlists, les boutons qui en créent disparaissent */
const canAdd = computed(() => library.value.playlists.length < MAX_PLAYLISTS)

function activate(playlist: Playlist) {
  library.value.activePlaylistId = playlist.id
  ui.closePanelIfCovering()
}

const vFocus = {
  mounted: (el: HTMLElement) => {
    el.focus()
  },
}

/** renommage sur place */
const renamingId = ref<Id | null>(null)
const draft = ref('')

function startRename(playlist: Playlist) {
  renamingId.value = playlist.id
  draft.value = playlist.name
}

function saveName(playlist: Playlist) {
  const name = v.safeParse(nameSchema(80), draft.value)
  if (name.success) playlist.name = name.output
  renamingId.value = null
}

function duplicate(playlist: Playlist) {
  const taken = library.value.playlists.map((p) => p.name)
  const copy = duplicatePlaylist(
    playlist,
    freeName(`Copie de ${playlist.name}`.slice(0, 80), taken),
  )
  library.value.playlists.push(copy)
  notices.notify(`« ${copy.name} » créée.`)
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

/** création sur place, sans changer la playlist affichée */
const creating = ref(false)
const newName = ref('')

function create() {
  const name = v.safeParse(nameSchema(80), newName.value)
  if (!name.success) return
  library.value.playlists.push(createPlaylist(name.output))
  newName.value = ''
  creating.value = false
}

const canReload = computed(() => !library.value.playlists.some(isInitialPlaylist))

function reloadInitial() {
  library.value.playlists.push(createInitialPlaylist())
  notices.notify('Liste initiale ajoutée aux playlists.')
}
</script>

<template>
  <section class="playlists-section" aria-label="Playlists">
    <div v-if="canReorder || (canAdd && canReload)" class="top-actions">
      <button
        v-if="canReorder"
        type="button"
        class="text-button"
        :class="{ primary: reorganizing }"
        :aria-pressed="reorganizing"
        @click="reorganize"
      >
        <AppIcon :name="reorganizing ? 'close' : 'move'" />
        {{ reorganizing ? 'Terminer la réorganisation' : 'Réorganiser la liste' }}
      </button>
      <button v-if="canAdd && canReload" type="button" class="text-button" @click="reloadInitial">
        Recharger la liste initiale
      </button>
    </div>
    <TransitionGroup tag="ul" name="reveal" class="playlists">
      <li
        v-for="playlist in library.playlists"
        :key="playlist.id"
        :class="{ active: playlist.id === activePlaylist.id }"
      >
        <form
          v-if="renamingId === playlist.id"
          class="inline-form"
          @submit.prevent="saveName(playlist)"
        >
          <input
            v-model="draft"
            v-focus
            type="text"
            maxlength="80"
            :aria-label="`Nouveau nom de « ${playlist.name} »`"
            @keydown.esc.stop.prevent="renamingId = null"
          />
          <button type="submit" class="icon-button" aria-label="Valider le nom" title="Valider">
            <AppIcon name="check" />
          </button>
          <button
            type="button"
            class="icon-button"
            aria-label="Annuler le renommage"
            title="Annuler"
            @click="renamingId = null"
          >
            <AppIcon name="close" />
          </button>
        </form>
        <div v-else class="head">
          <strong>{{ playlist.name }}</strong>
          <span class="meta">
            {{ plural(radioCount(playlist), 'radio') }}
            <template v-if="playlist.id === activePlaylist.id"> · playlist courante</template>
          </span>
        </div>
        <div v-if="renamingId !== playlist.id" class="buttons">
          <button
            v-if="playlist.id !== activePlaylist.id"
            type="button"
            class="text-button primary"
            @click="activate(playlist)"
          >
            Afficher
          </button>
          <button
            v-if="playlist.id !== activePlaylist.id && radioCount(playlist) > 0"
            type="button"
            class="text-button"
            @click="merge(playlist)"
          >
            Ajouter à la courante
          </button>
          <span class="tools">
            <button
              type="button"
              class="icon-button"
              :aria-label="`Renommer ${playlist.name}`"
              title="Renommer"
              @click="startRename(playlist)"
            >
              <AppIcon name="edit" />
            </button>
            <button
              v-if="canAdd"
              type="button"
              class="icon-button"
              :aria-label="`Dupliquer ${playlist.name}`"
              title="Dupliquer"
              @click="duplicate(playlist)"
            >
              <AppIcon name="copy" />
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
          </span>
        </div>
      </li>
    </TransitionGroup>
    <div v-if="canAdd" class="new">
      <Transition name="reveal" mode="out-in">
        <form v-if="creating" class="inline-form" @submit.prevent="create">
          <input
            v-model="newName"
            v-focus
            type="text"
            maxlength="80"
            placeholder="Nom de la playlist"
            aria-label="Nom de la nouvelle playlist"
            @keydown.esc.stop.prevent="creating = false"
          />
          <button type="submit" class="text-button primary">Créer</button>
          <button
            type="button"
            class="icon-button"
            aria-label="Annuler la création"
            title="Annuler"
            @click="creating = false"
          >
            <AppIcon name="close" />
          </button>
        </form>
        <button
          v-else
          type="button"
          class="add"
          aria-label="Nouvelle playlist"
          title="Nouvelle playlist"
          @click="creating = true"
        >
          <AppIcon name="plus" />
        </button>
      </Transition>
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

.top-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.tools {
  display: flex;
  gap: 0.15rem;
  margin-left: auto;
}

.inline-form {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.5rem;
}

.inline-form input {
  flex: 1;
  min-width: 0;
  padding: 0.45rem 0.6rem;
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--page-bg) 70%, transparent);
  color: inherit;
  font: inherit;
}

.new {
  margin-top: 0.6rem;
}

.new .inline-form {
  margin: 0;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--player-title);
  border-radius: 0.6rem;
}

.add {
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 3rem;
  border: 2px dashed color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.6rem;
  background: none;
  color: inherit;
  font-size: 1.5rem;
  cursor: pointer;
  transition:
    border-color 0.15s,
    color 0.15s;
}

.add:hover,
.add:focus-visible {
  border-color: var(--player-title);
  color: var(--player-title);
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
