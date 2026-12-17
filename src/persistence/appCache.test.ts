import { describe, expect, it } from 'vitest'
import { isOwnCache } from './appCache'

describe('isOwnCache', () => {
  const scope = 'https://exemple.github.io/radiolala/'
  it('ne retient que les caches de cette installation de Radiolala', () => {
    expect(isOwnCache(`radiolala-precache-v2-${scope}`, scope)).toBe(true)
    expect(isOwnCache(`radiolala-runtime-${scope}`, scope)).toBe(true)
    expect(isOwnCache('workbox-precache-v2-https://exemple.github.io/autre/', scope)).toBe(false)
    expect(
      isOwnCache('radiolala-precache-v2-https://exemple.github.io/radiolala/dist/', scope),
    ).toBe(false)
    expect(isOwnCache('autre-appli', scope)).toBe(false)
  })
})
