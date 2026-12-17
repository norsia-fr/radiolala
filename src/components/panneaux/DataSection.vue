<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, reactive, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Id } from '@/domain/common'
import { createInitialPlaylist } from '@/domain/initialLibrary'
import { radioCount } from '@/domain/libraryOps'
import {
  buildShareFile,
  describeReport,
  importShareFile,
  MAX_FILE_BYTES,
  readShareFile,
  shareFileName,
  type ShareFile,
} from '@/domain/share'
import { appRegistration, clearAppCache } from '@/persistence/appCache'
import { clearAll } from '@/persistence/storage'
import { useAppearanceStore } from '@/stores/appearance'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'

const { library, activePlaylist } = storeToRefs(useLibraryStore())
const { appearance } = storeToRefs(useAppearanceStore())
const notices = useNoticesStore()
const dialogs = useDialogsStore()

const plural = (n: number, word: string) => `${String(n)} ${word}${n > 1 ? 's' : ''}`

/* ---- Exporter : tout est choisi d'avance, on retire ce qu'on ne veut pas ---- */

const leftOut = reactive(new Set<Id>())
const keep = reactive({ appearance: true, palettes: true, styles: true })
const exportChoice = computed(() => ({
  playlists: library.value.playlists.filter((p) => !leftOut.has(p.id)),
  appearance: keep.appearance,
  palettes: keep.palettes && appearance.value.palettes.length > 0,
  styles: keep.styles && appearance.value.styles.length > 0,
}))
const somethingToExport = computed(() => {
  const c = exportChoice.value
  return c.playlists.length > 0 || c.appearance || c.palettes || c.styles
})

function toggle<T>(set: Set<T>, value: T, kept: boolean) {
  if (kept) set.delete(value)
  else set.add(value)
}

function exportedFile(): File {
  const content = buildShareFile(appearance.value, exportChoice.value)
  return new File([JSON.stringify(content, null, 1)], shareFileName(), {
    type: 'application/json',
  })
}

/** partage direct (mobile) : seulement si l'appareil sait partager ce genre de fichier */
const canShare = (() => {
  try {
    const probe = new File(['{}'], 'radiolala.json', { type: 'application/json' })
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
})()

async function share() {
  try {
    await navigator.share({ files: [exportedFile()], title: 'Radiolala' })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    notices.notify('Partage impossible : enregistrez plutôt le fichier.', 'error')
  }
}

function download() {
  const file = exportedFile()
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
  notices.notify(`Fichier « ${file.name} » enregistré.`)
}

/* ---- Importer : aperçu, choix, puis import ---- */

const pending = ref<ShareFile | null>(null)
const skipped = reactive(new Set<number>())
const take = reactive({ appearance: true, palettes: true, styles: true })
const dragging = ref(false)
const picker = ref<HTMLInputElement | null>(null)

const importChoice = computed(() => {
  const file = pending.value
  return {
    playlists: (file?.playlists ?? []).map((_, i) => i).filter((i) => !skipped.has(i)),
    appearance: Boolean(file?.appearance) && take.appearance,
    palettes: Boolean(file?.palettes?.length) && take.palettes,
    styles: Boolean(file?.styles?.length) && take.styles,
  }
})
const somethingToImport = computed(() => {
  const c = importChoice.value
  return c.playlists.length > 0 || c.appearance || c.palettes || c.styles
})

async function open(file: File | undefined) {
  if (!file) return
  const result =
    file.size > MAX_FILE_BYTES ? { status: 'too-big' as const } : readShareFile(await file.text())
  if (result.status === 'ok') {
    skipped.clear()
    Object.assign(take, { appearance: true, palettes: true, styles: true })
    pending.value = result.file
    return
  }
  notices.notify(
    result.status === 'too-big'
      ? 'Fichier trop gros pour être un partage de Radiolala.'
      : 'Fichier incompatible : ce n’est pas un fichier de partage de Radiolala (v3).',
    'error',
  )
}

function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  void open(input.files?.[0])
  input.value = ''
}

function onDrop(event: DragEvent) {
  dragging.value = false
  void open(event.dataTransfer?.files[0])
}

function runImport() {
  if (!pending.value) return
  const report = importShareFile(pending.value, importChoice.value, library.value, appearance.value)
  pending.value = null
  notices.notify(describeReport(report))
}

/* ---- Nettoyer ---- */

const UNDO_HINT = 'Vous pourrez annuler avec la flèche ↶ en haut du panneau.'

async function emptyPlaylist() {
  const playlist = activePlaylist.value
  const ok = await dialogs.confirm({
    title: `Vider « ${playlist.name} »`,
    message: `Ses ${plural(radioCount(playlist), 'radio')} et ses dossiers seront retirés. ${UNDO_HINT}`,
    confirmLabel: 'Vider',
    danger: true,
  })
  if (ok) playlist.items = []
}

/** déjà la seule liste initiale, intacte ? alors rien à réinitialiser */
const withoutIds = (value: unknown) =>
  JSON.stringify(value, (key, data: unknown) => (key === 'id' ? undefined : data))
const isInitial = computed(() => {
  const [only, ...others] = library.value.playlists
  if (!only || others.length) return false
  const initial = createInitialPlaylist()
  return only.name === initial.name && withoutIds(only.items) === withoutIds(initial.items)
})

async function resetPlaylists() {
  const count = library.value.playlists.length
  const ok = await dialogs.confirm({
    title: 'Revenir à la liste initiale',
    message: `${count > 1 ? `Vos ${String(count)} playlists seront remplacées` : 'Votre playlist sera remplacée'} par la liste initiale. ${UNDO_HINT}`,
    confirmLabel: 'Remplacer',
    danger: true,
  })
  if (!ok) return
  const initial = createInitialPlaylist()
  library.value.playlists = [initial]
  library.value.activePlaylistId = initial.id
}

async function eraseAll() {
  const ok = await dialogs.confirm({
    title: 'Tout effacer',
    message:
      'Playlists, apparence, palettes et styles personnels, historique et réglages de Radiolala seront effacés de cet appareil. Cela ne peut pas être annulé : exportez d’abord ce que vous voulez garder.',
    confirmLabel: 'Tout effacer',
    danger: true,
  })
  if (!ok) return
  clearAll()
  location.reload()
}

/** seulement s'il y a une installation (service worker) à réparer */
const installed = ref(false)
onMounted(async () => {
  installed.value = (await appRegistration()) !== undefined
})

async function resetCache() {
  const ok = await dialogs.confirm({
    title: 'Vider le cache de l’application',
    message:
      'À utiliser en cas de souci après une mise à jour. L’application va se recharger (la lecture s’arrête) ; vos données sont gardées.',
    confirmLabel: 'Vider et recharger',
  })
  if (!ok) return
  await clearAppCache()
  location.reload()
}

const exportedOn = computed(() =>
  pending.value ? new Date(pending.value.exportedAt).toLocaleDateString('fr-FR') : '',
)
</script>

<template>
  <section class="data" aria-label="Données">
    <details open>
      <summary>Exporter</summary>
      <p class="hint">Un fichier à garder ou à envoyer, à ouvrir ensuite avec « Importer ».</p>
      <fieldset>
        <legend>Playlists</legend>
        <label v-for="playlist in library.playlists" :key="playlist.id" class="switch setting">
          <span>
            {{ playlist.name }} <small>{{ plural(radioCount(playlist), 'radio') }}</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            :checked="!leftOut.has(playlist.id)"
            @change="toggle(leftOut, playlist.id, ($event.target as HTMLInputElement).checked)"
          />
        </label>
      </fieldset>
      <fieldset>
        <legend>Apparence</legend>
        <label class="switch setting">
          <span>Apparence actuelle <small>couleurs et style</small></span>
          <input v-model="keep.appearance" type="checkbox" role="switch" />
        </label>
        <label v-if="appearance.palettes.length" class="switch setting">
          <span>
            Palettes personnelles <small>{{ appearance.palettes.length }}</small>
          </span>
          <input v-model="keep.palettes" type="checkbox" role="switch" />
        </label>
        <label v-if="appearance.styles.length" class="switch setting">
          <span>
            Styles personnels <small>{{ appearance.styles.length }}</small>
          </span>
          <input v-model="keep.styles" type="checkbox" role="switch" />
        </label>
      </fieldset>
      <div v-if="somethingToExport" class="buttons">
        <button v-if="canShare" type="button" class="text-button primary" @click="share">
          <AppIcon name="external" /> Partager…
        </button>
        <button type="button" class="text-button" :class="{ primary: !canShare }" @click="download">
          <AppIcon name="data" /> Enregistrer le fichier
        </button>
      </div>
      <p v-else class="hint">Choisissez au moins un élément.</p>
    </details>

    <details open>
      <summary>Importer</summary>
      <div
        v-if="!pending"
        class="drop"
        :class="{ dragging }"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="onDrop"
      >
        <button type="button" class="text-button primary" @click="picker?.click()">
          Choisir un fichier…
        </button>
        <span class="hint">ou déposez-le ici</span>
        <input
          ref="picker"
          type="file"
          accept=".json,application/json"
          class="visually-hidden"
          tabindex="-1"
          aria-label="Fichier à importer"
          @change="onPick"
        />
      </div>

      <div v-else class="preview">
        <p class="hint">
          Fichier du {{ exportedOn }}.
          <template v-if="pending.playlists?.length">
            Ses playlists s’ajoutent aux vôtres, sans rien remplacer.
          </template>
        </p>
        <fieldset v-if="pending.playlists?.length">
          <legend>Playlists</legend>
          <label v-for="(playlist, i) in pending.playlists" :key="i" class="switch setting">
            <span>
              {{ playlist.name }}
              <small>{{
                plural(
                  playlist.items.reduce(
                    (n, item) => n + (item.kind === 'radio' ? 1 : item.radios.length),
                    0,
                  ),
                  'radio',
                )
              }}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              :checked="!skipped.has(i)"
              @change="toggle(skipped, i, ($event.target as HTMLInputElement).checked)"
            />
          </label>
        </fieldset>
        <fieldset v-if="pending.appearance || pending.palettes?.length || pending.styles?.length">
          <legend>Apparence</legend>
          <label v-if="pending.appearance" class="switch setting">
            <span>Apparence <small>remplace couleurs et style actuels</small></span>
            <input v-model="take.appearance" type="checkbox" role="switch" />
          </label>
          <label v-if="pending.palettes?.length" class="switch setting">
            <span>
              Palettes personnelles <small>{{ pending.palettes.length }}</small>
            </span>
            <input v-model="take.palettes" type="checkbox" role="switch" />
          </label>
          <label v-if="pending.styles?.length" class="switch setting">
            <span>
              Styles personnels <small>{{ pending.styles.length }}</small>
            </span>
            <input v-model="take.styles" type="checkbox" role="switch" />
          </label>
        </fieldset>
        <div class="buttons">
          <button
            v-if="somethingToImport"
            type="button"
            class="text-button primary"
            @click="runImport"
          >
            Importer
          </button>
          <button type="button" class="text-button" @click="pending = null">Abandonner</button>
        </div>
      </div>
    </details>

    <details>
      <summary>Nettoyer</summary>
      <div class="cleanup">
        <div v-if="activePlaylist.items.length" class="action">
          <button type="button" class="text-button danger" @click="emptyPlaylist">
            Vider « {{ activePlaylist.name }} »
          </button>
          <span class="hint">Retire toutes ses radios et ses dossiers.</span>
        </div>
        <div v-if="!isInitial" class="action">
          <button type="button" class="text-button danger" @click="resetPlaylists">
            Revenir à la liste initiale
          </button>
          <span class="hint">Remplace toutes vos playlists par celle de départ.</span>
        </div>
        <div class="action">
          <button type="button" class="text-button danger" @click="eraseAll">Tout effacer</button>
          <span class="hint">Toutes les données de Radiolala sur cet appareil, sans retour.</span>
        </div>
        <div v-if="installed" class="action">
          <button type="button" class="text-button" @click="resetCache">
            Vider le cache de l’application
          </button>
          <span class="hint">En secours après une mise à jour ; vos données sont gardées.</span>
        </div>
      </div>
    </details>
  </section>
</template>

<style scoped>
details {
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

details[open] {
  padding-bottom: 0.75rem;
}

summary {
  padding: 0.75rem 0.25rem;
  font-weight: 600;
  cursor: pointer;
}

details > :not(summary) {
  margin-inline: 0.25rem;
}

fieldset {
  margin: 0.5rem 0 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

legend {
  padding: 0;
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.75;
}

.setting {
  justify-content: space-between;
  gap: 1rem;
  margin: 0.6rem 0;
  font-size: 0.9rem;
}

.setting span {
  min-width: 0;
  overflow-wrap: anywhere;
}

small {
  margin-left: 0.3rem;
  opacity: 0.7;
}

.hint {
  margin-block: 0.25rem 0.5rem;
  font-size: 0.85rem;
  opacity: 0.8;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.buttons .text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.cleanup {
  display: grid;
  gap: 0.9rem;
}

.action {
  display: grid;
  justify-items: start;
  gap: 0.2rem;
}

.action .hint {
  margin: 0;
}

.drop {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  border: 2px dashed color-mix(in oklch, currentColor 30%, transparent);
  border-radius: 0.6rem;
}

.drop .hint {
  margin: 0;
}

.drop.dragging {
  border-color: var(--player-title);
  background: color-mix(in oklch, var(--player-title) 12%, transparent);
}
</style>
