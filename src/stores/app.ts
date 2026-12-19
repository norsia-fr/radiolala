import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

/** invitation à installer (Chromium) : pas encore dans les types du DOM */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// écoutés dès le chargement du module : l'invitation peut arriver avant le montage de l'appli
const installPrompt = shallowRef<InstallPromptEvent | null>(null)
const installed = ref(
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true,
)
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt.value = event as InstallPromptEvent
})
window.addEventListener('appinstalled', () => {
  installPrompt.value = null
  installed.value = true
})

/** iPhone et iPad (Safari n'a pas d'invitation : on explique la marche à suivre) */
const isIos =
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

export const useAppStore = defineStore('app', () => {
  const { needRefresh, updateServiceWorker } = useRegisterSW()

  /** 'prompt' : le navigateur sait installer ; 'ios' : consigne à montrer ; null : rien à proposer */
  const installMode = computed<'prompt' | 'ios' | null>(() => {
    if (installed.value) return null
    if (installPrompt.value) return 'prompt'
    return isIos && window.isSecureContext ? 'ios' : null
  })

  async function install(): Promise<void> {
    const prompt = installPrompt.value
    if (!prompt) return
    installPrompt.value = null
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') installed.value = true
  }

  return {
    version: __APP_VERSION__,
    needRefresh,
    update: () => updateServiceWorker(),
    installMode,
    install,
  }
})
