<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { computed, reactive, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ColorSwatches from '@/components/ui/ColorSwatches.vue'
import { COUNTRY_CODES, LANGUAGE_CODES } from '@/data/codes'
import type { Id } from '@/domain/common'
import { RadioDataSchema, type RadioData } from '@/domain/library'
import { nextItemColors } from '@/domain/libraryOps'
import { useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { collator, countryName, languageName } from '@/utils/names'

export interface RadioFormResult {
  data: RadioData
  playlistId: Id
  folderId: Id | null
}

/** Formulaire d'une nouvelle radio : l'essentiel d'abord, le reste dans « Plus de détails » */
const props = defineProps<{ formId: string; playlistId: Id }>()
const emit = defineEmits<{ save: [result: RadioFormResult] }>()

const { library } = storeToRefs(useLibraryStore())
const { appearance } = storeToRefs(useAppearanceStore())

const countries = COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
  collator.compare(a.name, b.name),
)
const languageOptions = LANGUAGE_CODES.map((code) => ({ code, name: languageName(code) })).sort(
  (a, b) => collator.compare(a.name, b.name),
)

const playlistOf = (id: Id) => library.value.playlists.find((p) => p.id === id)

function initialForm() {
  const target = playlistOf(props.playlistId)
  const colors = target ? nextItemColors(target, appearance.value.radios) : { color: '#0d6efd' }
  return {
    name: '',
    streamUrl: '',
    homepage: '',
    description: '',
    tags: '',
    country: '',
    languages: [] as string[],
    addLanguage: '',
    color: colors.color,
    customNameColor: Boolean(colors.nameColor),
    nameColor: colors.nameColor ?? '#ffffff',
    folderId: '',
  }
}

const form = reactive(initialForm())
watch(
  () => props.playlistId,
  () => {
    form.folderId = ''
  },
)
const errors = ref<Partial<Record<keyof RadioData, string>>>({})

const folders = computed(
  () => playlistOf(props.playlistId)?.items.filter((item) => item.kind === 'folder') ?? [],
)

const MESSAGES: Partial<Record<keyof RadioData, string>> = {
  name: 'Indiquez un nom (120 caractères au plus).',
  streamUrl: 'Indiquez une adresse commençant par http:// ou https://.',
  homepage: 'Adresse de site invalide (http:// ou https://).',
  description: '1000 caractères au plus.',
  tags: 'Genres : 30 au plus, de 50 caractères chacun au plus.',
}
const DETAIL_FIELDS: (keyof RadioData)[] = ['homepage', 'description', 'tags']
const detailsOpen = ref(false)

function addLanguage() {
  if (form.addLanguage && !form.languages.includes(form.addLanguage)) {
    form.languages.push(form.addLanguage)
  }
  form.addLanguage = ''
}

function candidate(): Record<string, unknown> {
  const optional = (value: string) => (value.trim() ? value.trim() : undefined)
  const data: Record<string, unknown> = {
    name: form.name,
    streamUrl: form.streamUrl,
    homepage: optional(form.homepage),
    description: optional(form.description),
    tags: form.tags.split(',').filter((tag) => tag.trim()),
    country: optional(form.country),
    languages: form.languages,
    color: form.color,
    nameColor: form.customNameColor ? form.nameColor : undefined,
  }
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))
}

function submit() {
  const result = v.safeParse(RadioDataSchema, candidate())
  if (!result.success) {
    const next: typeof errors.value = {}
    for (const issue of result.issues) {
      const key = issue.path?.[0]?.key as keyof RadioData | undefined
      if (key && !next[key]) next[key] = MESSAGES[key] ?? 'Valeur invalide.'
    }
    errors.value = next
    if (DETAIL_FIELDS.some((key) => next[key])) detailsOpen.value = true
    return
  }
  errors.value = {}
  emit('save', {
    data: result.output,
    playlistId: props.playlistId,
    folderId: form.folderId || null,
  })
}
</script>

<template>
  <form :id="formId" class="radio-form" novalidate @submit.prevent="submit">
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
    <ColorSwatches v-model="form.color" label="Couleur" :colors="appearance.radios" />
    <label v-if="folders.length > 0" class="field">
      Dossier
      <select v-model="form.folderId">
        <option value="">Aucun</option>
        <option v-for="f in folders" :key="f.id" :value="f.id">{{ f.name }}</option>
      </select>
    </label>

    <details
      class="more"
      :open="detailsOpen"
      @toggle="detailsOpen = ($event.target as HTMLDetailsElement).open"
    >
      <summary>Plus de détails</summary>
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
          <label :for="`${formId}-language`">Langues</label>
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
          <select :id="`${formId}-language`" v-model="form.addLanguage" @change="addLanguage">
            <option value="">Ajouter une langue…</option>
            <option v-for="l in languageOptions" :key="l.code" :value="l.code">{{ l.name }}</option>
          </select>
        </div>
      </div>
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
    </details>
    <slot />
  </form>
</template>

<style scoped>
.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  align-items: start;
  gap: 0 1rem;
}

.columns .field {
  align-content: start;
}

details.more {
  margin: 0.5rem 0;
}

details.more > summary {
  padding: 0.5rem 0;
  font-size: 0.95rem;
  cursor: pointer;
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
</style>
