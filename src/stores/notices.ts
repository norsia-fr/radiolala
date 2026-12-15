import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface NoticeAction {
  label: string
  run: () => void
}

export interface Notice {
  id: number
  text: string
  kind: 'info' | 'error'
  action?: NoticeAction
  /** un message du même groupe remplace le précédent */
  group?: string
}

export const useNoticesStore = defineStore('notices', () => {
  const notices = ref<Notice[]>([])
  let nextId = 1

  function dismiss(id: number) {
    notices.value = notices.value.filter((notice) => notice.id !== id)
  }

  function notify(
    text: string,
    kind: Notice['kind'] = 'info',
    durationMs = 6000,
    extra: { action?: NoticeAction; group?: string } = {},
  ) {
    // un message répété, ou du même groupe, remplace le précédent (son action a pu changer)
    const id = nextId++
    notices.value = [
      ...notices.value.filter(
        (notice) => notice.text !== text && (!extra.group || notice.group !== extra.group),
      ),
      { id, text, kind, ...extra },
    ].slice(-3)
    if (durationMs > 0) {
      setTimeout(() => {
        dismiss(id)
      }, durationMs)
    }
  }

  function runAction(notice: Notice) {
    dismiss(notice.id)
    notice.action?.run()
  }

  return { notices, notify, dismiss, runAction }
})
