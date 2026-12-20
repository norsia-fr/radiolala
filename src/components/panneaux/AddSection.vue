<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import FolderForm, { type FolderFormResult } from '@/components/bibliotheque/FolderForm.vue'
import RadioForm, { type RadioFormResult } from '@/components/bibliotheque/RadioForm.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ToggleChoice from '@/components/ui/ToggleChoice.vue'
import type { Id } from '@/domain/common'
import { addFolder, addRadio } from '@/domain/libraryOps'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import SearchSection from './SearchSection.vue'

type Kind = 'radio' | 'folder'
type RadioMode = 'search' | 'manual'

const { library, activePlaylist } = storeToRefs(useLibraryStore())
const ui = useUiStore()
const { addTargetId, addTarget, previewId, previewed, shownPlaylist } = storeToRefs(ui)

const kind = ref<Kind | null>(null)
const radioMode = ref<RadioMode | null>(null)
/** dernier ajout : le panneau attend « Terminé » ou « Ajouter un autre » */
const done = ref<{ kind: Kind; name: string } | null>(null)
const formKey = ref(0)

const targetId = computed({
  get: () => addTarget.value.id,
  set: (id: Id) => {
    addTargetId.value = id === activePlaylist.value.id ? null : id
    if (previewId.value) previewId.value = addTargetId.value
  },
})
const previewing = computed(() => previewed.value === addTarget.value)

function togglePreview() {
  previewId.value = previewing.value ? null : addTarget.value.id
}

function restart() {
  done.value = null
  formKey.value++
}

function finish() {
  done.value = null
  kind.value = null
  radioMode.value = null
}

function addedRadio({ data, playlistId, folderId }: RadioFormResult) {
  const playlist = library.value.playlists.find((p) => p.id === playlistId)
  if (!playlist) return
  const radio = addRadio(playlist, data, folderId)
  done.value = { kind: 'radio', name: radio.name }
  if (playlist === shownPlaylist.value) ui.reveal(radio.id)
}

function addedFolder(data: FolderFormResult) {
  const playlist = addTarget.value
  const folder = addFolder(playlist, data)
  done.value = { kind: 'folder', name: folder.name }
  if (playlist === shownPlaylist.value) ui.reveal(folder.id)
}
</script>

<template>
  <section class="add-section" aria-label="Ajouter">
    <div class="target">
      <label v-if="library.playlists.length > 1" class="target-choice">
        Dans
        <select v-model="targetId">
          <option v-for="p in library.playlists" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </label>
      <p v-else>
        Dans « <strong>{{ addTarget.name }}</strong> »
      </p>
      <Transition name="reveal">
        <button
          v-if="addTarget !== activePlaylist"
          type="button"
          class="icon-button"
          :class="{ on: previewing }"
          :aria-pressed="previewing"
          :aria-label="`Voir « ${addTarget.name} » dans la liste`"
          :title="previewing ? `Revenir à « ${activePlaylist.name} »` : 'Voir cette playlist'"
          @click="togglePreview"
        >
          <AppIcon name="eye" />
        </button>
      </Transition>
    </div>

    <ToggleChoice
      v-model="kind"
      label="Que voulez-vous ajouter ?"
      :choices="[
        { value: 'radio', label: 'Radio', icon: 'radio' },
        { value: 'folder', label: 'Dossier', icon: 'folder' },
      ]"
      @update:model-value="done = null"
    />

    <Transition name="reveal" mode="out-in">
      <div v-if="kind === 'radio'">
        <ToggleChoice
          v-model="radioMode"
          small
          label="Comment ajouter la radio ?"
          :choices="[
            { value: 'search', label: 'Rechercher', icon: 'search' },
            { value: 'manual', label: 'À la main', icon: 'edit' },
          ]"
          @update:model-value="done = null"
        />
        <Transition name="reveal" mode="out-in">
          <SearchSection v-if="radioMode === 'search'" :playlist="addTarget" />
          <div v-else-if="radioMode === 'manual' && done" class="done" role="status">
            <p>
              <AppIcon name="check" /> « {{ done.name }} » ajoutée dans « {{ addTarget.name }} ».
            </p>
            <div class="actions">
              <button type="button" class="text-button" @click="restart">
                Ajouter une autre radio
              </button>
              <button type="button" class="text-button primary" @click="finish">Terminé</button>
            </div>
          </div>
          <RadioForm
            v-else-if="radioMode === 'manual'"
            :key="formKey"
            form-id="add-radio"
            :playlist-id="addTarget.id"
            compact
            @save="addedRadio"
          >
            <div class="actions">
              <button type="submit" class="text-button primary">
                <AppIcon name="plus" /> Ajouter
              </button>
            </div>
          </RadioForm>
        </Transition>
      </div>

      <div v-else-if="kind === 'folder'">
        <Transition name="reveal" mode="out-in">
          <div v-if="done" class="done" role="status">
            <p>
              <AppIcon name="check" /> Dossier « {{ done.name }} » créé dans «
              {{ addTarget.name }} ».
            </p>
            <div class="actions">
              <button type="button" class="text-button" @click="restart">
                Créer un autre dossier
              </button>
              <button type="button" class="text-button primary" @click="finish">Terminé</button>
            </div>
          </div>
          <FolderForm
            v-else
            :key="`${addTarget.id}-${String(formKey)}`"
            form-id="add-folder"
            :playlist="addTarget"
            @save="addedFolder"
          >
            <div class="actions">
              <button type="submit" class="text-button primary">
                <AppIcon name="plus" /> Créer
              </button>
            </div>
          </FolderForm>
        </Transition>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.target {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.5rem;
}

.target p {
  margin: 0;
}

.target-choice {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.target-choice select {
  flex: 1;
  min-width: 0;
  padding: 0.45rem 0.6rem;
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--page-bg) 70%, transparent);
  color: inherit;
  font: inherit;
}

.icon-button.on {
  color: var(--accent-fg);
  background: var(--player-title);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.done {
  padding: 0.75rem;
  border-radius: 0.55rem;
  background: color-mix(in oklch, var(--player-title) 12%, transparent);
}

.done p {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
