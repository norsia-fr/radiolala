<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Id } from '@/domain/common'
import { locate, moveItem, removeItem } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useHistoryStore } from '@/stores/history'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { usePlayerStore } from '@/stores/player'
import { formatListening } from '@/utils/format'
import { countryName, languageName } from '@/utils/names'
import { safeUrl } from '@/utils/safeUrl'
import RadioForm, { type RadioFormResult } from './RadioForm.vue'

const props = defineProps<{ radioId: Id }>()
const emit = defineEmits<{ close: [] }>()

const { library } = storeToRefs(useLibraryStore())
const player = usePlayerStore()
const { nowPlaying, isActive } = storeToRefs(player)
const dialogs = useDialogsStore()
const historyStore = useHistoryStore()
const notices = useNoticesStore()

const found = computed(() => locate(library.value, props.radioId))
const radio = computed(() => (found.value?.item.kind === 'radio' ? found.value.item : undefined))
const editing = ref(false)
const listened = computed(() =>
  radio.value ? formatListening(historyStore.listenedSeconds(radio.value.streamUrl)) : '',
)

function save({ data, playlistId, folderId }: RadioFormResult) {
  const target = radio.value
  if (!target || !found.value) return
  const { volume } = target
  for (const key of Object.keys(target) as (keyof typeof target)[]) {
    if (key !== 'kind' && key !== 'id') Reflect.deleteProperty(target, key)
  }
  Object.assign(target, data, volume === undefined ? {} : { volume })
  if (found.value.playlist.id !== playlistId || (found.value.folder?.id ?? null) !== folderId) {
    moveItem(library.value, target.id, { playlistId, folderId, beforeId: null })
  }
  editing.value = false
}

async function remove() {
  const r = radio.value
  if (!r) return
  const ok = await dialogs.confirm({
    title: 'Supprimer la radio',
    message: `Supprimer « ${r.name} » de la playlist ?`,
    confirmLabel: 'Supprimer',
    danger: true,
  })
  if (!ok) return
  removeItem(library.value, r.id)
  notices.notify(`« ${r.name} » supprimée.`)
  emit('close')
}

const playing = computed(() => isActive.value && nowPlaying.value?.id === radio.value?.id)
const homepage = computed(() => (radio.value?.homepage ? safeUrl(radio.value.homepage) : undefined))
const stream = computed(() => (radio.value ? safeUrl(radio.value.streamUrl) : undefined))
</script>

<template>
  <AppDialog
    ref="dialog"
    :title="editing ? 'Modifier la radio' : (radio?.name ?? '')"
    wide
    @close="emit('close')"
  >
    <dl v-if="!editing && radio" class="details">
      <template v-if="radio.description">
        <dt>Description</dt>
        <dd class="pre">{{ radio.description }}</dd>
      </template>
      <template v-if="radio.tags.length">
        <dt>Genres</dt>
        <dd>{{ radio.tags.join(', ') }}</dd>
      </template>
      <template v-if="radio.country">
        <dt>Pays</dt>
        <dd>{{ countryName(radio.country) }}</dd>
      </template>
      <template v-if="radio.languages.length">
        <dt>Langue{{ radio.languages.length > 1 ? 's' : '' }}</dt>
        <dd>{{ radio.languages.map(languageName).join(', ') }}</dd>
      </template>
      <template v-if="radio.codec || radio.bitrate">
        <dt>Format</dt>
        <dd>
          {{
            [radio.codec, radio.bitrate ? `${radio.bitrate} kbit/s` : '']
              .filter(Boolean)
              .join(' · ')
          }}
        </dd>
      </template>
      <template v-if="homepage">
        <dt>Site</dt>
        <dd>
          <a :href="homepage" target="_blank" rel="noopener noreferrer">
            {{ radio.homepage }} <AppIcon name="external" />
          </a>
        </dd>
      </template>
      <template v-if="listened">
        <dt>Temps d’écoute</dt>
        <dd>{{ listened }}</dd>
      </template>
      <dt>Flux</dt>
      <dd>
        <a v-if="stream" :href="stream" target="_blank" rel="noopener noreferrer">
          {{ radio.streamUrl }} <AppIcon name="external" />
        </a>
      </dd>
      <template v-if="radio.volume !== undefined">
        <dt>Volume mémorisé</dt>
        <dd>{{ Math.round(radio.volume * 100) }} %</dd>
      </template>
      <dt>Rangée dans</dt>
      <dd>
        {{ found?.playlist.name
        }}<template v-if="found?.folder"> › {{ found.folder.name }}</template>
      </dd>
    </dl>

    <RadioForm
      v-else-if="radio && found"
      form-id="radio-form"
      :radio
      :playlist-id="found.playlist.id"
      :folder-id="found.folder?.id ?? null"
      choose-playlist
      @save="save"
    />

    <template #footer>
      <template v-if="editing">
        <button type="button" class="text-button" @click="editing = false">Annuler</button>
        <button type="submit" form="radio-form" class="text-button primary">Enregistrer</button>
      </template>
      <template v-else-if="radio">
        <button type="button" class="text-button" @click="remove">
          <AppIcon name="trash" /> Supprimer
        </button>
        <button type="button" class="text-button" @click="editing = true">
          <AppIcon name="edit" /> Modifier
        </button>
        <button type="button" class="text-button primary" @click="player.toggle(radio)">
          <AppIcon :name="playing ? 'stop' : 'play'" /> {{ playing ? 'Arrêter' : 'Écouter' }}
        </button>
      </template>
    </template>
  </AppDialog>
</template>

<style scoped>
.details {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.4rem 1rem;
  margin: 0;
}

dt {
  opacity: 0.65;
}

dd {
  margin: 0;
  overflow-wrap: anywhere;
}

dd a {
  color: inherit;
}

.pre {
  white-space: pre-line;
}

:deep(.text-button) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
