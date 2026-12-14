const pad = (n: number) => String(n).padStart(2, '0')

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return h > 0 ? `${String(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

const clockFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

export function formatClock(timestamp: number): string {
  return clockFormat.format(timestamp)
}

const dayMonth = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const fullDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' })
const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' })

/** « à l'instant », « il y a 5 min », « hier 14:30 », « lundi 09:10 », « 3 mars 18:00 »… */
export function formatRelative(timestamp: number, now = Date.now()): string {
  const minutes = Math.floor((now - timestamp) / 60_000)
  if (minutes < 1) return 'à l’instant'
  if (minutes < 60) return `il y a ${String(minutes)} min`

  const date = new Date(timestamp)
  const time = formatClock(timestamp)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const daysAgo = (days: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - days)

  if (date >= today) return `aujourd’hui ${time}`
  if (date >= daysAgo(1)) return `hier ${time}`
  if (date >= daysAgo(6)) return `${weekday.format(date)} ${time}`
  const day =
    date.getFullYear() === today.getFullYear() ? dayMonth.format(date) : fullDate.format(date)
  return `${day} ${time}`
}

/** temps d'écoute : « 12 min », « 1 h 05 min » (en dessous d'une minute : chaîne vide) */
export function formatListening(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  if (minutes < 1) return ''
  if (minutes < 60) return `${String(minutes)} min`
  return `${String(Math.floor(minutes / 60))} h ${pad(minutes % 60)} min`
}
