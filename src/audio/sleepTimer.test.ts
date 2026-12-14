import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SleepTimer } from './sleepTimer'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('SleepTimer', () => {
  it('se déclenche à l’heure prévue', () => {
    const onExpire = vi.fn()
    const onChange = vi.fn()
    const timer = new SleepTimer({ onExpire, onChange })
    timer.start(5 * 60_000)
    expect(onChange).toHaveBeenLastCalledWith(Date.now() + 5 * 60_000)
    vi.advanceTimersByTime(5 * 60_000 - 1)
    expect(onExpire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onExpire).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(timer.endsAt).toBeNull()
    timer.dispose()
  })

  it('se base sur l’heure réelle (veille de l’appareil)', () => {
    let clock = 0
    const onExpire = vi.fn()
    const timer = new SleepTimer({ onExpire, now: () => clock })
    timer.start(30 * 60_000)
    clock = 31 * 60_000
    document.dispatchEvent(new Event('visibilitychange'))
    expect(onExpire).toHaveBeenCalledOnce()
    timer.dispose()
  })

  it('peut être annulé ou relancé', () => {
    const onExpire = vi.fn()
    const timer = new SleepTimer({ onExpire })
    timer.start(60_000)
    timer.cancel()
    vi.advanceTimersByTime(120_000)
    expect(onExpire).not.toHaveBeenCalled()
    timer.start(60_000)
    timer.start(120_000)
    vi.advanceTimersByTime(60_000)
    expect(onExpire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(60_000)
    expect(onExpire).toHaveBeenCalledOnce()
    timer.dispose()
  })
})
