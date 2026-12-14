import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import {
  describeCriteria,
  RadioBrowser,
  type SearchCriteria,
  type Station,
} from '@/services/radioBrowser'

export type SearchStatus = 'idle' | 'loading' | 'done' | 'error'

/** recherche Radio-Browser : gardée tant que l'appli est ouverte (onglets, panneau refermé) */
export const useSearchStore = defineStore('search', () => {
  const client = new RadioBrowser()
  const criteria = ref<SearchCriteria>({
    name: '',
    country: '',
    language: '',
    genre: '',
    httpsOnly: false,
    limit: 20,
  })
  const status = ref<SearchStatus>('idle')
  const results = shallowRef<Station[]>([])
  /** résumé de la dernière recherche faite */
  const searched = ref('')
  const server = ref<string | null>(null)
  let controller: AbortController | null = null

  async function run() {
    controller?.abort()
    const current = new AbortController()
    controller = current
    const snapshot = { ...criteria.value }
    status.value = 'loading'
    try {
      results.value = await client.search(snapshot, current.signal)
      searched.value = describeCriteria(snapshot)
      status.value = 'done'
    } catch {
      if (current.signal.aborted) return
      results.value = []
      searched.value = describeCriteria(snapshot)
      status.value = 'error'
    } finally {
      if (controller === current) server.value = client.server
    }
  }

  function countClick(station: Station) {
    client.countClick(station.id)
  }

  return { criteria, status, results, searched, server, run, countClick }
})
