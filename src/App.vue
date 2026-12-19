<script setup lang="ts">
import { storeToRefs } from 'pinia'
import LibraryView from '@/components/bibliotheque/LibraryView.vue'
import HistoryPanel from '@/components/panneaux/HistoryPanel.vue'
import OptionsPanel from '@/components/panneaux/OptionsPanel.vue'
import { usePanelGestures } from '@/components/panneaux/usePanelGestures'
import PlayerBar from '@/components/player/PlayerBar.vue'
import DialogHost from '@/components/ui/DialogHost.vue'
import NoticeArea from '@/components/ui/NoticeArea.vue'
import WhatsNew from '@/components/ui/WhatsNew.vue'
import { useAppearanceStore } from '@/stores/appearance'
import { useEditsStore } from '@/stores/edits'
import { useSettingsStore } from '@/stores/settings'

useAppearanceStore()
useEditsStore()
usePanelGestures()
const { settings } = storeToRefs(useSettingsStore())
</script>

<template>
  <PlayerBar />
  <main v-if="!settings.listHidden">
    <LibraryView />
  </main>
  <OptionsPanel />
  <HistoryPanel />
  <NoticeArea />
  <DialogHost />
  <WhatsNew />
</template>
