import type * as v from 'valibot'
import { ref, watch, type Ref } from 'vue'
import { createWriter, flushWhenHidden, load, type PersistedSpec } from '@/persistence/storage'
import { useNoticesStore } from './notices'

export function usePersisted<TSchema extends v.GenericSchema>(
  spec: PersistedSpec<TSchema>,
  label: string,
  fallback: () => v.InferOutput<TSchema>,
): Ref<v.InferOutput<TSchema>> {
  const notices = useNoticesStore()
  const result = load(spec)
  const value = ref(result.status === 'ok' ? result.value : fallback()) as Ref<
    v.InferOutput<TSchema>
  >
  if (result.status === 'rejected') {
    notices.notify(
      `${label} : données enregistrées illisibles ou incompatibles, valeurs par défaut utilisées` +
        (result.backupKey ? ' (une copie a été conservée).' : '.'),
      'error',
      0,
    )
  }

  const writer = createWriter(spec, {
    onError: (error) => {
      notices.notify(
        error === 'quota'
          ? 'Stockage plein : les dernières modifications n’ont pas pu être enregistrées.'
          : 'Enregistrement impossible dans ce navigateur.',
        'error',
        0,
      )
    },
  })
  watch(
    value,
    (current) => {
      writer.schedule(current)
    },
    { deep: true },
  )
  flushWhenHidden(writer.flush)
  return value
}
