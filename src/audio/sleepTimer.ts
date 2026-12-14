// Les minuteries longues dérivent quand l'appareil se met en veille : on vérifie l'heure réelle
// au moins une fois par minute et à chaque retour sur la page.
const MAX_WAIT = 60_000

export class SleepTimer {
  #endsAt: number | null = null
  #timer: ReturnType<typeof setTimeout> | undefined
  readonly #onExpire: () => void
  readonly #onChange: (endsAt: number | null) => void
  readonly #now: () => number

  constructor({
    onExpire,
    onChange = () => {},
    now = Date.now,
  }: {
    onExpire: () => void
    onChange?: (endsAt: number | null) => void
    now?: () => number
  }) {
    this.#onExpire = onExpire
    this.#onChange = onChange
    this.#now = now
    document.addEventListener('visibilitychange', this.#check)
  }

  get endsAt(): number | null {
    return this.#endsAt
  }

  start(durationMs: number): void {
    clearTimeout(this.#timer)
    this.#endsAt = this.#now() + durationMs
    this.#onChange(this.#endsAt)
    this.#arm()
  }

  cancel(): void {
    clearTimeout(this.#timer)
    this.#timer = undefined
    if (this.#endsAt === null) return
    this.#endsAt = null
    this.#onChange(null)
  }

  dispose(): void {
    this.cancel()
    document.removeEventListener('visibilitychange', this.#check)
  }

  #arm(): void {
    if (this.#endsAt === null) return
    const remaining = this.#endsAt - this.#now()
    this.#timer = setTimeout(this.#check, Math.max(0, Math.min(remaining, MAX_WAIT)))
  }

  readonly #check = (): void => {
    if (this.#endsAt === null) return
    clearTimeout(this.#timer)
    if (this.#now() >= this.#endsAt) {
      this.cancel()
      this.#onExpire()
    } else {
      this.#arm()
    }
  }
}
