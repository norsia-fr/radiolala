<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { locate } from '@/domain/libraryOps'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import FolderSheet from './FolderSheet.vue'
import PlaylistsSheet from './PlaylistsSheet.vue'
import RadioSheet from './RadioSheet.vue'

const ui = useUiStore()
const { sheet } = storeToRefs(ui)
const { library } = storeToRefs(useLibraryStore())

const item = computed(() =>
  sheet.value?.kind === 'item' ? locate(library.value, sheet.value.id)?.item : undefined,
)

function close() {
  sheet.value = null
}
</script>

<template>
  <RadioSheet v-if="item?.kind === 'radio'" :key="item.id" :radio-id="item.id" @close="close" />
  <FolderSheet
    v-else-if="item?.kind === 'folder'"
    :key="item.id"
    :folder-id="item.id"
    @close="close"
  />
  <RadioSheet
    v-else-if="sheet?.kind === 'new-radio'"
    :radio-id="null"
    :folder-id="sheet.folderId"
    @close="close"
  />
  <PlaylistsSheet v-else-if="sheet?.kind === 'playlists'" @close="close" />
</template>
