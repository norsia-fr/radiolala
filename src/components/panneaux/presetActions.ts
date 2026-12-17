import { nextTick } from 'vue'
import { MAX_PRESETS } from '@/domain/appearance'
import type { Id } from '@/domain/common'
import { useAppearanceStore } from '@/stores/appearance'
import { useDialogsStore } from '@/stores/dialogs'
import { useNoticesStore } from '@/stores/notices'

interface Wording {
  /** « palettes » ou « styles » dans le store */
  kind: 'palettes' | 'styles'
  /** « la palette », « le style » */
  the: string
  label: string
  saveMessage: string
  removed: string
}

/** enregistrer, renommer, supprimer une palette ou un style personnel */
export function usePresetActions(wording: Wording) {
  const store = useAppearanceStore()
  const dialogs = useDialogsStore()
  const notices = useNoticesStore()

  async function save(create: (name: string) => { id: Id }) {
    // au-delà, l'apparence enregistrée serait refusée au prochain chargement
    if (store.appearance[wording.kind].length >= MAX_PRESETS) {
      notices.notify(`${String(MAX_PRESETS)} ${wording.kind} au plus.`, 'error')
      return
    }
    const name = await dialogs.prompt({
      title: `Enregistrer ${wording.the}`,
      message: wording.saveMessage,
      label: wording.label,
      confirmLabel: 'Enregistrer',
      maxLength: 60,
    })
    if (!name) return
    const created = create(name)
    await nextTick()
    document.getElementById(`preset-${created.id}`)?.focus()
  }

  async function rename(item: { id: Id; name: string }) {
    const name = await dialogs.prompt({
      title: `Renommer ${wording.the}`,
      label: wording.label,
      value: item.name,
      confirmLabel: 'Renommer',
      maxLength: 60,
    })
    if (name) store.rename(wording.kind, item.id, name)
  }

  async function remove(item: { id: Id; name: string }) {
    const ok = await dialogs.confirm({
      title: `Supprimer ${wording.the}`,
      message: `« ${item.name} » sera supprimé${wording.the.startsWith('la') ? 'e' : ''}. ${wording.removed}`,
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (ok) store.remove(wording.kind, item.id)
  }

  return { save, rename, remove }
}
