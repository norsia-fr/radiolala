<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onMounted, ref, useTemplateRef } from 'vue'
import { radioCount } from '@/domain/libraryOps'
import { appRegistration, isOwnCache } from '@/persistence/appCache'
import { PREFIX } from '@/persistence/storage'
import { useAppStore } from '@/stores/app'
import { useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'

const app = useAppStore()
const { library } = storeToRefs(useLibraryStore())
const { appearance } = storeToRefs(useAppearanceStore())
const notices = useNoticesStore()
const list = useTemplateRef<HTMLElement>('list')

const rows = ref<{ label: string; value: string }[]>([])
// presse-papiers et stockage n'existent qu'en contexte sécurisé (https), malgré les types
const canCopy = 'clipboard' in navigator

const yesNo = (value: boolean) => (value ? 'oui' : 'non')
const size = (bytes: number) =>
  bytes < 1_000_000
    ? `${String(Math.round(bytes / 1000))} ko`
    : `${(bytes / 1_000_000).toFixed(1)} Mo`

/** uniquement l'état technique de l'appli : aucun nom de radio ni de playlist */
onMounted(async () => {
  const registration = await appRegistration()
  const caches =
    registration && 'caches' in window
      ? (await window.caches.keys()).filter((name) => isOwnCache(name, registration.scope))
      : []
  const storage = 'storage' in navigator ? navigator.storage : undefined
  const estimate = await storage?.estimate().catch(() => undefined)
  const persisted = await storage?.persisted().catch(() => false)
  let own = 0
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(PREFIX)) own += key.length + (localStorage.getItem(key)?.length ?? 0)
  }
  const radios = library.value.playlists.reduce((n, p) => n + radioCount(p), 0)
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches

  rows.value = [
    { label: 'Version', value: app.version },
    { label: 'Adresse', value: location.origin + location.pathname },
    { label: 'Connexion sécurisée (https)', value: yesNo(window.isSecureContext) },
    {
      label: 'Service worker',
      value: registration
        ? `${registration.active ? 'actif' : 'en attente'} (${registration.scope})`
        : 'serviceWorker' in navigator
          ? 'aucun'
          : 'non disponible ici',
    },
    { label: 'Caches de Radiolala', value: caches.length ? caches.join(', ') : 'aucun' },
    { label: 'Ouverte comme application', value: yesNo(standalone) },
    {
      label: 'Installation proposée',
      value:
        app.installMode === 'prompt'
          ? 'oui'
          : app.installMode === 'ios'
            ? 'consigne iPhone/iPad'
            : 'non',
    },
    { label: 'Mise à jour en attente', value: yesNo(app.needRefresh) },
    { label: 'Données de Radiolala', value: size(own * 2) },
    {
      label: 'Stockage du site',
      value: estimate?.quota
        ? `${size(estimate.usage ?? 0)} sur ${size(estimate.quota)}${persisted ? ', protégé' : ''}`
        : 'inconnu',
    },
    {
      label: 'Bibliothèque',
      value: `${String(library.value.playlists.length)} playlist(s), ${String(radios)} radio(s)`,
    },
    {
      label: 'Créations',
      value: `${String(appearance.value.palettes.length)} palette(s), ${String(appearance.value.styles.length)} style(s)`,
    },
    {
      label: 'Écran',
      value: `${String(innerWidth)} × ${String(innerHeight)}, densité ${String(devicePixelRatio)}`,
    },
    { label: 'Langue', value: navigator.language },
    { label: 'Navigateur', value: navigator.userAgent },
  ]
})

const asText = () =>
  ['Diagnostic Radiolala', ...rows.value.map((row) => `${row.label} : ${row.value}`)].join('\n')

async function copy() {
  try {
    await navigator.clipboard.writeText(asText())
    notices.notify('Diagnostic copié : collez-le dans votre signalement.')
  } catch {
    notices.notify('Copie refusée par le navigateur.', 'error')
  }
}

/** sans presse-papiers (page en http) : on sélectionne, il reste à copier soi-même */
function select() {
  if (!list.value) return
  getSelection()?.selectAllChildren(list.value)
  notices.notify('Texte sélectionné : copiez-le (Ctrl+C, ou appui long).')
}
</script>

<template>
  <div class="diagnostic">
    <dl ref="list" aria-label="Diagnostic">
      <template v-for="row in rows" :key="row.label">
        <dt>{{ row.label }}</dt>
        <dd>{{ row.value }}</dd>
      </template>
    </dl>
    <button v-if="rows.length && canCopy" type="button" class="text-button primary" @click="copy">
      Copier le diagnostic
    </button>
    <button v-else-if="rows.length" type="button" class="text-button" @click="select">
      Sélectionner le diagnostic
    </button>
  </div>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: minmax(8rem, auto) 1fr;
  gap: 0.3rem 0.8rem;
  margin: 0 0 0.8rem;
  font-size: 0.85rem;
}

dt {
  opacity: 0.75;
}

dd {
  margin: 0;
  overflow-wrap: anywhere;
}

@media (width < 30rem) {
  dl {
    grid-template-columns: 1fr;
  }

  dd {
    margin-bottom: 0.3rem;
  }
}
</style>
