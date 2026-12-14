import { defineStore } from 'pinia'
import { computed } from 'vue'
import { addListening, recordPlay, totalListening, type History } from '@/domain/history'
import type { Radio } from '@/domain/library'
import { HISTORY } from '@/persistence/keys'
import { usePersisted } from './persisted'
import { useSettingsStore } from './settings'

export const useHistoryStore = defineStore('history', () => {
  const history = usePersisted(HISTORY, 'Historique', (): History => [])
  const settingsStore = useSettingsStore()

  function record(radio: Radio) {
    if (settingsStore.settings.historyEnabled) history.value = recordPlay(history.value, radio)
  }

  function addListened(streamUrl: string, seconds: number) {
    history.value = addListening(history.value, streamUrl, seconds)
  }

  /** temps d'écoute cumulé d'un flux (0 s'il n'est pas dans l'historique) */
  function listenedSeconds(streamUrl: string) {
    return history.value.find((entry) => entry.radio.streamUrl === streamUrl)?.listenedSeconds ?? 0
  }

  const total = computed(() => totalListening(history.value))

  function remove(streamUrl: string) {
    history.value = history.value.filter((entry) => entry.radio.streamUrl !== streamUrl)
  }

  function clear() {
    history.value = []
  }

  return { history, total, record, addListened, listenedSeconds, remove, clear }
})
