<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'
import ProvisionalList from '@/components/bibliotheque/ProvisionalList.vue'
import PlayerBar from '@/components/player/PlayerBar.vue'
import NoticeArea from '@/components/ui/NoticeArea.vue'

const version = __APP_VERSION__
const { needRefresh, updateServiceWorker } = useRegisterSW()
</script>

<template>
  <PlayerBar />
  <main>
    <ProvisionalList />
  </main>
  <footer>
    Radiolala {{ version }}
    <button v-if="needRefresh" type="button" class="text-button" @click="updateServiceWorker()">
      Mettre à jour l’application
    </button>
  </footer>
  <NoticeArea />
</template>

<style scoped>
footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1rem 5rem;
  font-size: 0.8rem;
  opacity: 0.6;
}
</style>
