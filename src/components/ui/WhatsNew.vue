<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onMounted, ref } from 'vue'
import changelog from '@/assets/nouveautes.md?raw'
import { parseChangelog, releasesSince, type Release } from '@/domain/changelog'
import { appRegistration } from '@/persistence/appCache'
import { useAppStore } from '@/stores/app'
import { useSettingsStore } from '@/stores/settings'
import ChangelogDialog from './ChangelogDialog.vue'

const MAX_SHOWN = 5

const app = useAppStore()
const { settings } = storeToRefs(useSettingsStore())
const releases = ref<Release[]>([])
const installed = ref(false)

/** une fois par nouvelle version ; au tout premier lancement, rien à annoncer */
onMounted(async () => {
  const lastSeen = settings.value.lastSeenVersion
  settings.value.lastSeenVersion = app.version
  if (lastSeen === null) return
  const news = releasesSince(parseChangelog(changelog), lastSeen, app.version)
  installed.value = (await appRegistration()) !== undefined
  releases.value = news.slice(0, MAX_SHOWN)
})
</script>

<template>
  <ChangelogDialog
    v-if="releases.length"
    :title="`Radiolala ${app.version} : les nouveautés`"
    :releases
    @close="releases = []"
  >
    <template v-if="installed" #footer>
      <p class="tip">
        Un comportement étrange après la mise à jour ? Options → Données → Nettoyage → « Vider le
        cache de l’application » (vos données sont gardées).
      </p>
    </template>
  </ChangelogDialog>
</template>

<style scoped>
.tip {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.8;
}
</style>
