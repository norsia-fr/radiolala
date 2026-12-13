<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'

const version = __APP_VERSION__
const { needRefresh, updateServiceWorker } = useRegisterSW()
</script>

<template>
  <main class="placeholder">
    <h1>Radiolala</h1>
    <p>Version {{ version }} — en construction</p>
    <button v-if="needRefresh" type="button" @click="updateServiceWorker()">
      Mettre à jour l'application
    </button>
  </main>
</template>

<style scoped>
.placeholder {
  display: grid;
  place-content: center;
  min-height: 100dvh;
  text-align: center;
}

h1 {
  font-family: 'Merriweather', serif;
  margin: 0;
}
</style>
