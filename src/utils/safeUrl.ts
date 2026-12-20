import { isPlainHttpUrl } from '@/domain/common'

// Liens issus de données externes (fichiers importés, Radio-Browser) :
// seuls http(s) sont acceptés, pour neutraliser javascript:, data:, etc.
export function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.trim())
    return isPlainHttpUrl(url.href) ? url.href : null
  } catch {
    return null
  }
}
