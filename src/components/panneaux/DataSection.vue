<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, reactive, ref } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import ToggleChoice from '@/components/ui/ToggleChoice.vue'
import CleanupAction from './CleanupAction.vue'
import type { Id } from '@/domain/common'
import { duplicateIds, forgetVolumes, radioCount, removeRadios } from '@/domain/libraryOps'
import { radiosOf } from '@/domain/library'
import { hasDefaultPreferences, withDefaultPreferences } from '@/domain/settings'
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
import { useEditsStore } from '@/stores/edits'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore, type DataPart } from '@/stores/ui'

const { library } = storeToRefs(useLibraryStore())
const appearanceStore = useAppearanceStore()
const { appearance, isDefault } = storeToRefs(appearanceStore)
const { settings } = storeToRefs(useSettingsStore())
const edits = useEditsStore()
const { canUndo, canRedo } = storeToRefs(edits)
const notices = useNoticesStore()
const dialogs = useDialogsStore()
const { dataPart: part } = storeToRefs(useUiStore())

const parts: { value: DataPart; label: string; icon: IconName }[] = [
  { value: 'export', label: 'Exporter', icon: 'export' },
  { value: 'import', label: 'Importer', icon: 'import' },
  { value: 'cleanup', label: 'Nettoyage', icon: 'broom' },
]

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

/* ---- Nettoyage ---- */

const UNDO_HINT = 'Vous pourrez annuler avec la flèche ↶ en haut du panneau.'

/** doublons par playlist ; la radio en cours d'écoute est celle qu'on garde */
const duplicates = computed(() =>
  library.value.playlists
    .map((playlist) => ({ playlist, ids: duplicateIds(playlist, settings.value.lastRadioId) }))
    .filter(({ ids }) => ids.size > 0),
)
const duplicatesSummary = computed(() => {
  const found = duplicates.value
  const count = found.reduce((sum, { ids }) => sum + ids.size, 0)
  const where =
    found.length === 1
      ? `dans « ${found[0]?.playlist.name ?? ''} »`
      : `dans ${String(found.length)} playlists`
  return `${plural(count, 'radio')} en double ${where}`
})

async function removeDuplicates() {
  const ok = await dialogs.confirm({
    title: 'Retirer les doublons',
    message: `${duplicatesSummary.value} (même adresse de flux) : une seule de chaque est gardée. ${UNDO_HINT}`,
    confirmLabel: 'Retirer',
    danger: true,
  })
  if (!ok) return
  for (const { playlist, ids } of duplicates.value) removeRadios(playlist, ids)
  notices.notify('Doublons retirés.')
}

const lockedVolumes = computed(() =>
  library.value.playlists.reduce(
    (sum, playlist) =>
      sum + Array.from(radiosOf(playlist)).filter(({ radio }) => radio.volume !== undefined).length,
    0,
  ),
)

const volumesSummary = computed(() =>
  lockedVolumes.value > 1
    ? `${String(lockedVolumes.value)} radios ont un volume mémorisé (cadenas) : elles reprendront le volume général.`
    : 'Une radio a un volume mémorisé (cadenas) : elle reprendra le volume général.',
)

async function forgetAllVolumes() {
  const ok = await dialogs.confirm({
    title: 'Oublier les volumes',
    message: `${volumesSummary.value} Cela ne peut pas être annulé.`,
    confirmLabel: 'Oublier',
    danger: true,
  })
  if (!ok) return
  forgetVolumes(library.value.playlists)
  notices.notify('Volumes oubliés.')
}

function forgetChanges() {
  edits.clear()
  notices.notify('Modifications oubliées : ce qui est fait reste fait.')
}

const allDefault = computed(() => isDefault.value && hasDefaultPreferences(settings.value))

async function resetDefaults() {
  const ok = await dialogs.confirm({
    title: 'Réglages par défaut',
    message:
      'Couleurs, style, affichage et minuterie reviennent comme au premier lancement. Vos playlists, palettes et styles personnels, le volume et l’historique sont gardés. L’apparence pourra être rétablie avec la flèche ↶ en haut du panneau.',
    confirmLabel: 'Remettre par défaut',
    danger: true,
  })
  if (!ok) return
  appearanceStore.resetToDefault()
  Object.assign(settings.value, withDefaultPreferences(settings.value))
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
    <ToggleChoice v-model="part" label="Que faire ?" :choices="parts" />

    <Transition name="reveal" mode="out-in">
      <div v-if="part === 'export'" key="export" class="part">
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
          <button
            type="button"
            class="text-button"
            :class="{ primary: !canShare }"
            @click="download"
          >
            <AppIcon name="data" /> Enregistrer le fichier
          </button>
        </div>
        <p v-else class="hint">Choisissez au moins un élément.</p>
      </div>

      <div v-else-if="part === 'import'" key="import" class="part">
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
      </div>

      <div v-else-if="part === 'cleanup'" key="cleanup" class="part">
        <TransitionGroup tag="div" name="reveal" class="cleanup">
          <CleanupAction
            v-if="duplicates.length"
            key="duplicates"
            title="Retirer les doublons"
            @run="removeDuplicates"
          >
            {{ duplicatesSummary }} (même adresse de flux). Une seule de chaque est gardée ; vous
            pourrez annuler avec la flèche ↶.
          </CleanupAction>
          <CleanupAction
            v-if="lockedVolumes"
            key="volumes"
            title="Oublier les volumes"
            @run="forgetAllVolumes"
          >
            {{ volumesSummary }}
          </CleanupAction>
          <CleanupAction
            v-if="canUndo || canRedo"
            key="changes"
            title="Oublier les modifications"
            @run="forgetChanges"
          >
            Vide l’historique des flèches Annuler et Rétablir. Ce qui est fait reste fait : plus de
            retour en arrière possible.
          </CleanupAction>
          <CleanupAction
            v-if="!allDefault"
            key="defaults"
            title="Réglages par défaut"
            @run="resetDefaults"
          >
            Remet l’apparence (couleurs, style, affichage) et la minuterie comme au premier
            lancement. Vos playlists sont conservées.
          </CleanupAction>
          <CleanupAction key="erase" title="Tout effacer" @run="eraseAll">
            Efface toutes les données de Radiolala sur cet appareil : playlists, apparence, palettes
            et styles personnels, historique et réglages. Sans retour : exportez d’abord ce que vous
            voulez garder.
          </CleanupAction>
          <CleanupAction
            v-if="installed"
            key="cache"
            title="Vider le cache de l’application"
            @run="resetCache"
          >
            En secours, si l’application installée se comporte bizarrement après une mise à jour.
            Elle se recharge ; vos données sont conservées.
          </CleanupAction>
        </TransitionGroup>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.part {
  margin: 0.75rem 0.25rem 0;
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
