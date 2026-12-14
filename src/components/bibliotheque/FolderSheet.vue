<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { computed, reactive, ref, useTemplateRef } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { ColorSchema, nameSchema, type Id } from '@/domain/common'
import { locate, moveItem, removeItem } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'

const props = defineProps<{ folderId: Id }>()
const emit = defineEmits<{ close: [] }>()

const { library } = storeToRefs(useLibraryStore())
const dialogs = useDialogsStore()
const notices = useNoticesStore()
const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog')

const found = computed(() => locate(library.value, props.folderId))
const folder = computed(() => (found.value?.item.kind === 'folder' ? found.value.item : undefined))
const editing = ref(false)

const FormSchema = v.strictObject({
  name: nameSchema(120),
  description: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(1000))),
  color: ColorSchema,
  nameColor: v.optional(ColorSchema),
})

function initialForm() {
  const f = folder.value
  return {
    name: f?.name ?? '',
    description: f?.description ?? '',
    color: f?.color ?? '#0d6efd',
    customNameColor: Boolean(f?.nameColor),
    nameColor: f?.nameColor ?? '#ffffff',
    playlistId: found.value?.playlist.id ?? '',
  }
}
const form = reactive(initialForm())
const error = ref('')

function save() {
  const f = folder.value
  if (!f) return
  const result = v.safeParse(FormSchema, {
    name: form.name,
    color: form.color,
    ...(form.description.trim() ? { description: form.description } : {}),
    ...(form.customNameColor ? { nameColor: form.nameColor } : {}),
  })
  if (!result.success) {
    error.value = 'Indiquez un nom (120 caractères au plus).'
    return
  }
  delete f.description
  delete f.nameColor
  Object.assign(f, result.output)
  if (form.playlistId !== found.value?.playlist.id) {
    moveItem(library.value, f.id, { playlistId: form.playlistId, folderId: null, beforeId: null })
  }
  error.value = ''
  editing.value = false
}

async function remove(keepFolderRadios: boolean) {
  const f = folder.value
  if (!f) return
  const ok = await dialogs.confirm({
    title: 'Supprimer le dossier',
    message: keepFolderRadios
      ? `Supprimer le dossier « ${f.name} » ? Ses ${String(f.radios.length)} radios restent dans la playlist, à sa place.`
      : `Supprimer le dossier « ${f.name} » et ses ${String(f.radios.length)} radios ?`,
    confirmLabel: 'Supprimer',
    danger: true,
  })
  if (!ok) return
  removeItem(library.value, f.id, { keepFolderRadios })
  notices.notify(`Dossier « ${f.name} » supprimé.`)
  emit('close')
}

function cancelEdit() {
  Object.assign(form, initialForm())
  error.value = ''
  editing.value = false
}
</script>

<template>
  <AppDialog
    v-if="folder"
    ref="dialog"
    :title="editing ? 'Modifier le dossier' : folder.name"
    @close="emit('close')"
  >
    <template v-if="!editing">
      <p v-if="folder.description" class="pre">{{ folder.description }}</p>
      <p>
        {{ folder.radios.length }} radio{{ folder.radios.length > 1 ? 's' : '' }}, dans la playlist
        « {{ found?.playlist.name }} ».
      </p>
      <div class="danger-zone">
        <button type="button" class="text-button" @click="remove(true)">
          <AppIcon name="trash" /> Supprimer le dossier seul
        </button>
        <button type="button" class="text-button" @click="remove(false)">
          <AppIcon name="trash" /> Supprimer avec ses radios
        </button>
      </div>
    </template>

    <form v-else id="folder-form" novalidate @submit.prevent="save">
      <label class="field">
        Nom
        <input v-model="form.name" type="text" required maxlength="120" />
        <span v-if="error" class="error">{{ error }}</span>
      </label>
      <label class="field">
        Description
        <textarea v-model="form.description" rows="2" maxlength="1000"></textarea>
      </label>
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
      <label class="field">
        Playlist (le dossier y part avec ses radios)
        <select v-model="form.playlistId">
          <option v-for="p in library.playlists" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </label>
    </form>

    <template #footer>
      <template v-if="editing">
        <button type="button" class="text-button" @click="cancelEdit">Annuler</button>
        <button type="submit" form="folder-form" class="text-button primary">Enregistrer</button>
      </template>
      <template v-else>
        <button type="button" class="text-button" @click="dialog?.close()">Fermer</button>
        <button type="button" class="text-button primary" @click="editing = true">
          <AppIcon name="edit" /> Modifier
        </button>
      </template>
    </template>
  </AppDialog>
</template>

<style scoped>
.pre {
  white-space: pre-line;
}

.danger-zone {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.inline {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2rem;
}

:deep(.text-button) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
