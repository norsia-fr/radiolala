import { defineStore } from 'pinia'
import { shallowRef } from 'vue'

interface BaseRequest {
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
}

export type DialogRequest =
  | (BaseRequest & { type: 'confirm'; resolve: (ok: boolean) => void })
  | (BaseRequest & {
      type: 'prompt'
      label: string
      value: string
      maxLength: number
      resolve: (value: string | null) => void
    })

export const useDialogsStore = defineStore('dialogs', () => {
  const current = shallowRef<DialogRequest | null>(null)

  function confirm(options: BaseRequest): Promise<boolean> {
    settle(null)
    return new Promise((resolve) => {
      current.value = { ...options, type: 'confirm', resolve }
    })
  }

  function prompt(
    options: BaseRequest & { label: string; value?: string; maxLength?: number },
  ): Promise<string | null> {
    settle(null)
    return new Promise((resolve) => {
      current.value = {
        ...options,
        type: 'prompt',
        value: options.value ?? '',
        maxLength: options.maxLength ?? 80,
        resolve,
      }
    })
  }

  function settle(result: boolean | string | null) {
    const request = current.value
    current.value = null
    if (!request) return
    if (request.type === 'confirm') request.resolve(result === true)
    else request.resolve(typeof result === 'string' ? result : null)
  }

  return { current, confirm, prompt, settle }
})
