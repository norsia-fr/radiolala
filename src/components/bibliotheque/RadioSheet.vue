<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { computed, ref, useTemplateRef } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ColorSwatches from '@/components/ui/ColorSwatches.vue'
import { COUNTRY_CODES, LANGUAGE_CODES } from '@/data/codes'
import type { Id } from '@/domain/common'
import { RadioDataSchema } from '@/domain/library'
import { locate, moveItem, removeItem } from '@/domain/libraryOps'
import { useAppearanceStore } from '@/stores/appearance'
import { useHistoryStore } from '@/stores/history'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { usePlayerStore } from '@/stores/player'
import { readableTextColor } from '@/utils/color'
import { formatListening } from '@/utils/format'
import { collator, countryName, languageName } from '@/utils/names'
import { safeUrl } from '@/utils/safeUrl'
import { useSheetSnapshot } from './useSheetSnapshot'

const props = defineProps<{ radioId: Id }>()
const emit = defineEmits<{ close: [] }>()

const { library } = storeToRefs(useLibraryStore())
const { appearance } = storeToRefs(useAppearanceStore())
const player = usePlayerStore()
const { nowPlaying, isActive } = storeToRefs(player)
const historyStore = useHistoryStore()
const notices = useNoticesStore()
const dialog = useTemplateRef<{ close: () => void }>('dialog')

const found = computed(() => locate(library.value, props.radioId))
const radio = computed(() => (found.value?.item.kind === 'radio' ? found.value.item : undefined))
const playing = computed(() => isActive.value && nowPlaying.value?.id === radio.value?.id)
const listened = computed(() =>
  radio.value ? formatListening(historyStore.listenedSeconds(radio.value.streamUrl)) : '',
)
const format = computed(() =>
  [radio.value?.codec, radio.value?.bitrate ? `${String(radio.value.bitrate)} kbit/s` : '']
    .filter(Boolean)
    .join(' · '),
)

/* ---- Tout annuler ---- */

const snapshot = useSheetSnapshot()
const changed = snapshot.changed
/** remonte les champs : un texte refusé disparaît avec son message */
const revision = ref(0)

function revert() {
  snapshot.revert()
  renaming.value = false
  errors.value = {}
  revision.value++
}

/* ---- Nom ---- */

const renaming = ref(false)
const draft = ref('')
const vFocus = {
  mounted: (el: HTMLElement) => {
    el.focus()
  },
}

function startRename() {
  draft.value = radio.value?.name ?? ''
  renaming.value = true
}

function saveName() {
  const name = v.safeParse(RadioDataSchema.entries.name, draft.value)
  if (name.success && radio.value) radio.value.name = name.output
  renaming.value = false
}

/* ---- Rangement ---- */

const playlistId = computed({
  get: () => found.value?.playlist.id ?? '',
  set: (id: Id) => {
    moveItem(library.value, props.radioId, { playlistId: id, folderId: null, beforeId: null })
  },
})
const folders = computed(
  () => found.value?.playlist.items.filter((item) => item.kind === 'folder') ?? [],
)
const folderId = computed({
  get: () => found.value?.folder?.id ?? '',
  set: (id: string) => {
    moveItem(library.value, props.radioId, {
      playlistId: playlistId.value,
      folderId: id || null,
      beforeId: null,
    })
  },
})

/* ---- Couleurs ---- */

const color = computed({
  get: () => radio.value?.color ?? '#000000',
  set: (value: string) => {
    if (radio.value) radio.value.color = value
  },
})
const customName = computed({
  get: () => radio.value?.nameColor !== undefined,
  set: (on: boolean) => {
    const r = radio.value
    if (!r) return
    if (on) r.nameColor = readableTextColor(r.color)
    else delete r.nameColor
  },
})
const nameColor = computed({
  get: () => radio.value?.nameColor ?? '#ffffff',
  set: (value: string) => {
    if (radio.value) radio.value.nameColor = value
  },
})

/* ---- Champs enregistrés quand on les quitte ; une valeur refusée n'est pas enregistrée ---- */

type TextField = 'description' | 'tags' | 'homepage' | 'streamUrl'
const MESSAGES: Record<TextField, string> = {
  description: '1000 caractères au plus.',
  tags: 'Genres : 30 au plus, de 50 caractères chacun au plus.',
  homepage: 'Adresse de site invalide (http:// ou https://).',
  streamUrl: 'Indiquez une adresse commençant par http:// ou https://.',
}
const errors = ref<Partial<Record<TextField, string>>>({})
const valueOf = (event: Event) => (event.target as HTMLInputElement | HTMLTextAreaElement).value

function saveField(field: TextField, event: Event) {
  const r = radio.value
  if (!r) return
  const raw = valueOf(event)
  errors.value = { ...errors.value, [field]: undefined }
  if (field !== 'tags' && field !== 'streamUrl' && !raw.trim()) {
    Reflect.deleteProperty(r, field)
    return
  }
  const input = field === 'tags' ? raw.split(',').filter((tag) => tag.trim()) : raw
  const result = v.safeParse(RadioDataSchema.entries[field], input)
  if (!result.success) {
    errors.value = { ...errors.value, [field]: MESSAGES[field] }
    return
  }
  if (field === 'streamUrl') {
    if (result.output === r.streamUrl) return
    // le format connu était celui de l'ancien flux
    delete r.codec
    delete r.bitrate
  }
  Object.assign(r, { [field]: result.output })
}

const countries = COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
  collator.compare(a.name, b.name),
)
const languageOptions = LANGUAGE_CODES.map((code) => ({ code, name: languageName(code) })).sort(
  (a, b) => collator.compare(a.name, b.name),
)

const country = computed({
  get: () => radio.value?.country ?? '',
  set: (code: string) => {
    const r = radio.value
    if (!r) return
    if (code) r.country = code
    else delete r.country
  },
})

function addLanguage(event: Event) {
  const select = event.target as HTMLSelectElement
  const r = radio.value
  if (r && select.value && !r.languages.includes(select.value) && r.languages.length < 10) {
    r.languages.push(select.value)
  }
  select.value = ''
}

function removeLanguage(code: string) {
  const r = radio.value
  if (r) r.languages = r.languages.filter((l) => l !== code)
}

const homepage = computed(() => (radio.value?.homepage ? safeUrl(radio.value.homepage) : null))
const stream = computed(() => (radio.value ? safeUrl(radio.value.streamUrl) : null))

/* ---- Suppression : confirmée dans la fiche ---- */

const deleting = ref(false)

function remove() {
  const r = radio.value
  if (!r) return
  removeItem(library.value, r.id)
  notices.notify(`« ${r.name} » supprimée.`)
  emit('close')
}
</script>

<template>
  <AppDialog v-if="radio" ref="dialog" :title="radio.name" wide hide-close @close="emit('close')">
    <template #title>
      <form v-if="renaming" class="rename" @submit.prevent="saveName">
        <input
          v-model="draft"
          v-focus
          type="text"
          maxlength="120"
          aria-label="Nouveau nom de la radio"
          @keydown.esc.stop.prevent="renaming = false"
        />
        <button type="submit" class="icon-button" aria-label="Valider le nom" title="Valider">
          <AppIcon name="check" />
        </button>
      </form>
      <template v-else>{{ radio.name }}</template>
    </template>
    <template v-if="!renaming && !deleting" #header-actions>
      <button
        type="button"
        class="icon-button play"
        :aria-label="playing ? 'Arrêter' : 'Écouter'"
        :title="playing ? 'Arrêter' : 'Écouter'"
        @click="player.toggle(radio)"
      >
        <AppIcon :name="playing ? 'stop' : 'play'" />
      </button>
      <button
        type="button"
        class="icon-button"
        aria-label="Renommer la radio"
        title="Renommer"
        @click="startRename"
      >
        <AppIcon name="edit" />
      </button>
    </template>

    <Transition name="reveal" mode="out-in">
      <div v-if="deleting" key="delete" class="delete">
        <p>Supprimer « {{ radio.name }} » de la playlist ?</p>
        <button type="button" class="choice danger" @click="remove">
          <strong>Supprimer la radio</strong>
        </button>
      </div>

      <div v-else :key="`settings-${String(revision)}`">
        <p class="where">
          Dans
          <select
            v-if="library.playlists.length > 1"
            v-model="playlistId"
            aria-label="Playlist de la radio"
          >
            <option v-for="p in library.playlists" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
          <template v-else>« {{ found?.playlist.name }} »</template>
          <template v-if="folders.length">
            ›
            <select v-model="folderId" aria-label="Dossier de la radio">
              <option value="">Aucun dossier</option>
              <option v-for="f in folders" :key="f.id" :value="f.id">{{ f.name }}</option>
            </select>
          </template>
        </p>

        <dl v-if="format || listened || radio.volume !== undefined" class="facts">
          <div v-if="format">
            <dt>Format</dt>
            <dd>{{ format }}</dd>
          </div>
          <div v-if="listened">
            <dt>Temps d’écoute</dt>
            <dd>{{ listened }}</dd>
          </div>
          <div v-if="radio.volume !== undefined">
            <dt>Volume mémorisé</dt>
            <dd>{{ Math.round(radio.volume * 100) }} %</dd>
          </div>
        </dl>

        <ColorSwatches v-model="color" label="Couleur" :colors="appearance.radios" />
        <div class="name-color">
          <label class="switch setting">
            <span>Couleur du nom personnalisée</span>
            <input v-model="customName" type="checkbox" role="switch" />
          </label>
          <Transition name="reveal">
            <input
              v-if="customName"
              v-model="nameColor"
              type="color"
              aria-label="Couleur du nom de la radio"
            />
          </Transition>
        </div>

        <label class="field">
          Description
          <textarea
            :value="radio.description ?? ''"
            rows="2"
            maxlength="1000"
            placeholder="Ajouter une description"
            @change="saveField('description', $event)"
          ></textarea>
          <span v-if="errors.description" class="error">{{ errors.description }}</span>
        </label>
        <label class="field">
          Genres (séparés par des virgules)
          <input
            type="text"
            :value="radio.tags.join(', ')"
            placeholder="jazz, soul"
            @change="saveField('tags', $event)"
          />
          <span v-if="errors.tags" class="error">{{ errors.tags }}</span>
        </label>
        <div class="columns">
          <label class="field">
            Pays
            <select v-model="country">
              <option value="">—</option>
              <option v-for="c in countries" :key="c.code" :value="c.code">{{ c.name }}</option>
            </select>
          </label>
          <div class="field">
            <label for="radio-sheet-language">Langues</label>
            <ul v-if="radio.languages.length" class="chips">
              <li v-for="code in radio.languages" :key="code">
                {{ languageName(code) }}
                <button
                  type="button"
                  class="icon-button"
                  :aria-label="`Retirer ${languageName(code)}`"
                  @click="removeLanguage(code)"
                >
                  <AppIcon name="close" />
                </button>
              </li>
            </ul>
            <select
              v-if="radio.languages.length < 10"
              id="radio-sheet-language"
              @change="addLanguage"
            >
              <option value="">Ajouter une langue…</option>
              <option v-for="l in languageOptions" :key="l.code" :value="l.code">
                {{ l.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="field">
          <label for="radio-sheet-homepage">Site de la radio</label>
          <div class="with-link">
            <input
              id="radio-sheet-homepage"
              type="url"
              :value="radio.homepage ?? ''"
              placeholder="https://…"
              @change="saveField('homepage', $event)"
            />
            <a
              v-if="homepage"
              :href="homepage"
              target="_blank"
              rel="noopener noreferrer"
              class="icon-button"
              aria-label="Ouvrir le site"
              title="Ouvrir le site"
            >
              <AppIcon name="external" />
            </a>
          </div>
          <span v-if="errors.homepage" class="error">{{ errors.homepage }}</span>
        </div>
        <div class="field">
          <label for="radio-sheet-stream">Adresse du flux</label>
          <div class="with-link">
            <input
              id="radio-sheet-stream"
              type="url"
              :value="radio.streamUrl"
              required
              @change="saveField('streamUrl', $event)"
            />
            <a
              v-if="stream"
              :href="stream"
              target="_blank"
              rel="noopener noreferrer"
              class="icon-button"
              aria-label="Ouvrir le flux"
              title="Ouvrir le flux"
            >
              <AppIcon name="external" />
            </a>
          </div>
          <span v-if="errors.streamUrl" class="error">{{ errors.streamUrl }}</span>
        </div>
      </div>
    </Transition>

    <template #footer>
      <template v-if="deleting">
        <button type="button" class="text-button" @click="deleting = false">Annuler</button>
      </template>
      <template v-else>
        <button
          type="button"
          class="icon-button trash"
          aria-label="Supprimer la radio"
          title="Supprimer la radio"
          @click="deleting = true"
        >
          <AppIcon name="trash" />
        </button>
        <Transition name="reveal">
          <button
            v-if="changed"
            type="button"
            class="text-button"
            title="Remettre la radio comme à l’ouverture de la fiche"
            @click="revert"
          >
            <AppIcon name="undo" /> Tout annuler
          </button>
        </Transition>
        <button type="button" class="text-button primary" autofocus @click="dialog?.close()">
          Terminé
        </button>
      </template>
    </template>
  </AppDialog>
</template>

<style scoped>
.rename {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.rename input,
.with-link input,
.where select {
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--page-bg) 70%, transparent);
  color: inherit;
  font: inherit;
}

.rename input {
  flex: 1;
  min-width: 0;
  padding: 0.3rem 0.5rem;
}

.where {
  margin: 0 0 0.6rem;
  line-height: 2.2;
}

.where select {
  max-width: 100%;
  padding: 0.3rem 0.4rem;
  background: var(--panel-bg);
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.5rem;
  margin: 0 0 0.8rem;
  font-size: 0.9rem;
}

.facts dt {
  opacity: 0.65;
}

.facts dd {
  margin: 0;
}

.name-color {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-bottom: 0.8rem;
}

.setting {
  font-size: 0.9rem;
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

.with-link {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.with-link input {
  flex: 1;
  min-width: 0;
  padding: 0.45rem 0.6rem;
  font-size: 1rem;
}

.with-link a {
  color: inherit;
}

.play {
  background: var(--play-bg);
  color: var(--play-fg);
}

.delete p {
  margin: 0 0 0.75rem;
}

.choice {
  display: grid;
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 0;
  border-radius: 0.55rem;
  background: var(--stop-bg);
  color: var(--stop-fg);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.choice:hover {
  filter: brightness(1.1);
}

.trash {
  margin-right: auto;
  background: var(--stop-bg);
  color: var(--stop-fg);
}

:deep(.text-button) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
