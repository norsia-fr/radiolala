<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { computed, reactive, ref, useTemplateRef } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { COUNTRY_CODES, LANGUAGE_CODES } from '@/data/codes'
import type { Id } from '@/domain/common'
import { RadioDataSchema, type RadioData } from '@/domain/library'
import { addRadio, locate, moveItem, newItemColors, removeItem } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useHistoryStore } from '@/stores/history'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { usePlayerStore } from '@/stores/player'
import { useUiStore } from '@/stores/ui'
import { formatListening } from '@/utils/format'
import { collator, countryName, languageName } from '@/utils/names'
import { safeUrl } from '@/utils/safeUrl'

const props = defineProps<{ radioId: Id | null; folderId?: Id | null }>()
const emit = defineEmits<{ close: [] }>()

const { library, activePlaylist } = storeToRefs(useLibraryStore())
const player = usePlayerStore()
const { nowPlaying, isActive } = storeToRefs(player)
const ui = useUiStore()
const dialogs = useDialogsStore()
const historyStore = useHistoryStore()
const notices = useNoticesStore()
const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog')

const found = computed(() => (props.radioId ? locate(library.value, props.radioId) : undefined))
const radio = computed(() => (found.value?.item.kind === 'radio' ? found.value.item : undefined))
const editing = ref(props.radioId === null)
const listened = computed(() =>
  radio.value ? formatListening(historyStore.listenedSeconds(radio.value.streamUrl)) : '',
)

const countries = COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
  collator.compare(a.name, b.name),
)
const languageOptions = LANGUAGE_CODES.map((code) => ({ code, name: languageName(code) })).sort(
  (a, b) => collator.compare(a.name, b.name),
)

function initialForm() {
  const r = radio.value
  const colors = newItemColors(activePlaylist.value)
  return {
    name: r?.name ?? '',
    streamUrl: r?.streamUrl ?? '',
    homepage: r?.homepage ?? '',
    description: r?.description ?? '',
    tags: r?.tags.join(', ') ?? '',
    country: r?.country ?? '',
    languages: [...(r?.languages ?? [])],
    addLanguage: '',
    color: r?.color ?? colors.color,
    customNameColor: Boolean(r ? r.nameColor : colors.nameColor),
    nameColor: r?.nameColor ?? colors.nameColor ?? '#ffffff',
    playlistId: found.value?.playlist.id ?? activePlaylist.value.id,
    folderId: found.value ? (found.value.folder?.id ?? '') : (props.folderId ?? ''),
  }
}

const form = reactive(initialForm())
const errors = ref<Partial<Record<keyof RadioData, string>>>({})

const folders = computed(
  () =>
    library.value.playlists
      .find((p) => p.id === form.playlistId)
      ?.items.filter((item) => item.kind === 'folder') ?? [],
)

const MESSAGES: Partial<Record<keyof RadioData, string>> = {
  name: 'Indiquez un nom (120 caractères au plus).',
  streamUrl: 'Indiquez une adresse commençant par http:// ou https://.',
  homepage: 'Adresse de site invalide (http:// ou https://).',
  description: '1000 caractères au plus.',
  tags: 'Genres : 30 au plus, de 50 caractères chacun au plus.',
}

function addLanguage() {
  if (form.addLanguage && !form.languages.includes(form.addLanguage)) {
    form.languages.push(form.addLanguage)
  }
  form.addLanguage = ''
}

function candidate(): Record<string, unknown> {
  const r = radio.value
  const optional = (value: string) => (value.trim() ? value.trim() : undefined)
  const data: Record<string, unknown> = {
    name: form.name,
    streamUrl: form.streamUrl,
    homepage: optional(form.homepage),
    description: optional(form.description),
    tags: form.tags.split(',').filter((tag) => tag.trim()),
    country: optional(form.country),
    languages: form.languages,
    codec: r?.streamUrl === form.streamUrl.trim() ? r.codec : undefined,
    bitrate: r?.streamUrl === form.streamUrl.trim() ? r.bitrate : undefined,
    radioBrowserId: r?.radioBrowserId,
    color: form.color,
    nameColor: form.customNameColor ? form.nameColor : undefined,
  }
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))
}

function save() {
  const result = v.safeParse(RadioDataSchema, candidate())
  if (!result.success) {
    const next: typeof errors.value = {}
    for (const issue of result.issues) {
      const key = issue.path?.[0]?.key as keyof RadioData | undefined
      if (key && !next[key]) next[key] = MESSAGES[key] ?? 'Valeur invalide.'
    }
    errors.value = next
    return
  }
  const data = result.output
  const folderId = form.folderId || null
  const playlist = library.value.playlists.find((p) => p.id === form.playlistId)
  if (!playlist) return

  if (!radio.value || !found.value) {
    const created = addRadio(playlist, data, folderId)
    notices.notify(`« ${created.name} » ajoutée.`)
    dialog.value?.close()
    ui.closePanelIfCovering()
    ui.reveal(created.id)
    return
  }
  const target = radio.value
  const { volume } = target
  for (const key of Object.keys(target) as (keyof typeof target)[]) {
    if (key !== 'kind' && key !== 'id') Reflect.deleteProperty(target, key)
  }
  Object.assign(target, data, volume === undefined ? {} : { volume })
  if (found.value.playlist.id !== playlist.id || (found.value.folder?.id ?? null) !== folderId) {
    moveItem(library.value, target.id, { playlistId: playlist.id, folderId, beforeId: null })
  }
  errors.value = {}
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

function cancelEdit() {
  if (!radio.value) {
    dialog.value?.close()
    return
  }
  Object.assign(form, initialForm())
  errors.value = {}
  editing.value = false
}

const playing = computed(() => isActive.value && nowPlaying.value?.id === radio.value?.id)
const homepage = computed(() => (radio.value?.homepage ? safeUrl(radio.value.homepage) : undefined))
const stream = computed(() => (radio.value ? safeUrl(radio.value.streamUrl) : undefined))
</script>

<template>
  <AppDialog
    ref="dialog"
    :title="editing ? (radio ? 'Modifier la radio' : 'Nouvelle radio') : (radio?.name ?? '')"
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

    <form v-else id="radio-form" novalidate @submit.prevent="save">
      <label class="field">
        Nom
        <input v-model="form.name" type="text" required maxlength="120" />
        <span v-if="errors.name" class="error">{{ errors.name }}</span>
      </label>
      <label class="field">
        Adresse du flux
        <input v-model="form.streamUrl" type="url" required placeholder="https://…" />
        <span v-if="errors.streamUrl" class="error">{{ errors.streamUrl }}</span>
      </label>
      <label class="field">
        Site de la radio
        <input v-model="form.homepage" type="url" placeholder="https://…" />
        <span v-if="errors.homepage" class="error">{{ errors.homepage }}</span>
      </label>
      <label class="field">
        Description
        <textarea v-model="form.description" rows="3" maxlength="1000"></textarea>
        <span v-if="errors.description" class="error">{{ errors.description }}</span>
      </label>
      <label class="field">
        Genres (séparés par des virgules)
        <input v-model="form.tags" type="text" placeholder="jazz, soul" />
        <span v-if="errors.tags" class="error">{{ errors.tags }}</span>
      </label>
      <div class="columns">
        <label class="field">
          Pays
          <select v-model="form.country">
            <option value="">—</option>
            <option v-for="c in countries" :key="c.code" :value="c.code">{{ c.name }}</option>
          </select>
        </label>
        <div class="field">
          <label for="radio-language">Langues</label>
          <ul v-if="form.languages.length" class="chips">
            <li v-for="code in form.languages" :key="code">
              {{ languageName(code) }}
              <button
                type="button"
                class="icon-button"
                :aria-label="`Retirer ${languageName(code)}`"
                @click="form.languages = form.languages.filter((l) => l !== code)"
              >
                <AppIcon name="close" />
              </button>
            </li>
          </ul>
          <select id="radio-language" v-model="form.addLanguage" @change="addLanguage">
            <option value="">Ajouter une langue…</option>
            <option v-for="l in languageOptions" :key="l.code" :value="l.code">{{ l.name }}</option>
          </select>
        </div>
      </div>
      <div class="columns">
        <label class="field">
          Couleur
          <input v-model="form.color" type="color" />
        </label>
        <div class="field">
          Couleur du nom
          <label class="inline">
            <input v-model="form.customNameColor" type="radio" :value="false" /> Automatique
          </label>
          <label class="inline">
            <input v-model="form.customNameColor" type="radio" :value="true" /> Personnalisée
            <input
              v-if="form.customNameColor"
              v-model="form.nameColor"
              type="color"
              aria-label="Couleur du nom"
            />
          </label>
        </div>
      </div>
      <div v-if="library.playlists.length > 1 || folders.length > 0" class="columns">
        <label v-if="library.playlists.length > 1" class="field">
          Playlist
          <select v-model="form.playlistId" @change="form.folderId = ''">
            <option v-for="p in library.playlists" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </label>
        <label v-if="folders.length > 0" class="field">
          Dossier
          <select v-model="form.folderId">
            <option value="">Aucun</option>
            <option v-for="f in folders" :key="f.id" :value="f.id">{{ f.name }}</option>
          </select>
        </label>
      </div>
    </form>

    <template #footer>
      <template v-if="editing">
        <button type="button" class="text-button" @click="cancelEdit">Annuler</button>
        <button type="submit" form="radio-form" class="text-button primary">
          {{ radio ? 'Enregistrer' : 'Ajouter' }}
        </button>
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

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  align-items: start;
  gap: 0 1rem;
}

.columns .field {
  align-content: start;
}

.inline {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2rem;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.chips li {
  display: flex;
  align-items: center;
  padding-left: 0.6rem;
  border-radius: 1rem;
  background: color-mix(in oklch, currentColor 15%, transparent);
}

.chips .icon-button {
  font-size: 0.8rem;
}

:deep(.text-button) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
