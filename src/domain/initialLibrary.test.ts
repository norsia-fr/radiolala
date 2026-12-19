import { describe, expect, it } from 'vitest'
import { createInitialPlaylist, isInitialPlaylist } from './initialLibrary'

describe('isInitialPlaylist', () => {
  it('reconnaît une liste initiale intacte, quels que soient ses identifiants', () => {
    expect(isInitialPlaylist(createInitialPlaylist())).toBe(true)
  })

  it('ne la reconnaît plus une fois renommée ou modifiée', () => {
    const renamed = createInitialPlaylist()
    renamed.name = 'Autre'
    expect(isInitialPlaylist(renamed)).toBe(false)
    const changed = createInitialPlaylist()
    changed.items.pop()
    expect(isInitialPlaylist(changed)).toBe(false)
  })
})
