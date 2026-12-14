import { defineStore } from 'pinia'
import { useRegisterSW } from 'virtual:pwa-register/vue'

export const useAppStore = defineStore('app', () => {
  const { needRefresh, updateServiceWorker } = useRegisterSW()

  return {
    version: __APP_VERSION__,
    needRefresh,
    update: () => updateServiceWorker(),
  }
})
