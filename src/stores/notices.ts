import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Notice {
  id: number
  text: string
  kind: 'info' | 'error'
}

export const useNoticesStore = defineStore('notices', () => {
  const notices = ref<Notice[]>([])
  let nextId = 1

  function dismiss(id: number) {
    notices.value = notices.value.filter((notice) => notice.id !== id)
  }

  function notify(text: string, kind: Notice['kind'] = 'info', durationMs = 6000) {
    // un message répété remplace le précédent
    const id = nextId++
    notices.value = [
      ...notices.value.filter((notice) => notice.text !== text),
      { id, text, kind },
    ].slice(-3)
    if (durationMs > 0) {
      setTimeout(() => {
        dismiss(id)
      }, durationMs)
    }
  }

  return { notices, notify, dismiss }
})
