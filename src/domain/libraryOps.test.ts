import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { newId } from './common'
import {
  LibrarySchema,
  createPlaylist,
  type Library,
  type Playlist,
  type RadioData,
} from './library'
import {
  addFolder,
  addRadio,
  locate,
  mergePlaylist,
  moveItem,
  nextItemColors,
  radioCount,
  removeItem,
  removePlaylist,
  shiftItem,
  sortPlaylist,
} from './libraryOps'

const data = (name: string, extra: Partial<RadioData> = {}): RadioData => ({
  name,
  streamUrl: `https://exemple.fr/${encodeURIComponent(name)}.mp3`,
  tags: [],
  languages: [],
  color: '#112233',
  ...extra,
})

/** playlist : A, [Dossier : B, C], D */
function setup() {
  const playlist = createPlaylist('Test')
  const a = addRadio(playlist, data('A'))
  const folder = addFolder(playlist, { name: 'Dossier', color: '#445566' })
  const b = addRadio(playlist, data('B'), folder.id)
  const c = addRadio(playlist, data('C'), folder.id)
  const d = addRadio(playlist, data('D'))
  const other = createPlaylist('Autre')
  const library: Library = { playlists: [playlist, other], activePlaylistId: playlist.id }
  return { library, playlist, other, a, b, c, d, folder }
}

const names = (playlist: Playlist) =>
  playlist.items.map((item) =>
    item.kind === 'radio' ? item.name : `${item.name}[${item.radios.map((r) => r.name).join(',')}]`,
  )

const valid = (library: Library) => {
  expect(v.safeParse(LibrarySchema, library).issues).toBeUndefined()
}

describe('ajout et suppression', () => {
  it('ajoute au premier niveau ou dans un dossier', () => {
    const { playlist, library } = setup()
    expect(names(playlist)).toEqual(['A', 'Dossier[B,C]', 'D'])
    expect(radioCount(playlist)).toBe(4)
    valid(library)
  })

  it('prend la couleur suivante de la palette, la couleur du nom du dernier élément', () => {
    const palette = ['#111111', '#222222', '#333333']
    const playlist = createPlaylist('Vide')
    expect(nextItemColors(playlist, palette)).toEqual({ color: '#111111' })
    expect(nextItemColors(playlist, []).color).toBe('#0d6efd')
    addRadio(playlist, data('X', { color: '#333333', nameColor: '#ffffff' }))
    expect(nextItemColors(playlist, palette)).toEqual({ color: '#111111', nameColor: '#ffffff' })
    addRadio(playlist, data('Y', { color: '#222222' }))
    expect(nextItemColors(playlist, palette)).toEqual({ color: '#333333' })
    addRadio(playlist, data('Z', { color: '#abcdef' }))
    expect(nextItemColors(playlist, palette).color).toBe('#111111')
  })

  it('supprime un dossier seul en gardant ses radios à sa place', () => {
    const { library, playlist, folder } = setup()
    removeItem(library, folder.id, { keepFolderRadios: true })
    expect(names(playlist)).toEqual(['A', 'B', 'C', 'D'])
  })

  it('supprime un dossier avec ses radios', () => {
    const { library, playlist, folder } = setup()
    removeItem(library, folder.id)
    expect(names(playlist)).toEqual(['A', 'D'])
  })

  it('supprime une radio rangée dans un dossier', () => {
    const { library, playlist, b } = setup()
    expect(removeItem(library, b.id)).toBe(true)
    expect(names(playlist)).toEqual(['A', 'Dossier[C]', 'D'])
    expect(locate(library, b.id)).toBeUndefined()
  })
})

describe('moveItem', () => {
  it('réordonne au premier niveau', () => {
    const { library, playlist, a, d } = setup()
    moveItem(library, d.id, { playlistId: playlist.id, folderId: null, beforeId: a.id })
    expect(names(playlist)).toEqual(['D', 'A', 'Dossier[B,C]'])
    moveItem(library, d.id, { playlistId: playlist.id, folderId: null, beforeId: null })
    expect(names(playlist)).toEqual(['A', 'Dossier[B,C]', 'D'])
  })

  it('range une radio dans un dossier et l’en sort', () => {
    const { library, playlist, folder, a, b, d } = setup()
    moveItem(library, a.id, { playlistId: playlist.id, folderId: folder.id, beforeId: null })
    expect(names(playlist)).toEqual(['Dossier[B,C,A]', 'D'])
    moveItem(library, b.id, { playlistId: playlist.id, folderId: null, beforeId: d.id })
    expect(names(playlist)).toEqual(['Dossier[C,A]', 'B', 'D'])
    valid(library)
  })

  it('déplace un dossier avec ses radios vers une autre playlist', () => {
    const { library, playlist, other, folder } = setup()
    moveItem(library, folder.id, { playlistId: other.id, folderId: null, beforeId: null })
    expect(names(playlist)).toEqual(['A', 'D'])
    expect(names(other)).toEqual(['Dossier[B,C]'])
    valid(library)
  })

  it('refuse un dossier dans un dossier, ou une cible inconnue', () => {
    const { library, playlist, folder, a } = setup()
    const second = addFolder(playlist, { name: 'Second', color: '#000000' })
    const target = { playlistId: playlist.id, folderId: folder.id, beforeId: null }
    expect(moveItem(library, second.id, target)).toBe(false)
    expect(moveItem(library, a.id, { ...target, folderId: newId() })).toBe(false)
    expect(moveItem(library, a.id, { ...target, beforeId: newId() })).toBe(false)
    expect(names(playlist)).toEqual(['A', 'Dossier[B,C]', 'D', 'Second[]'])
  })

  it('décale d’un cran au clavier, sans sortir de la liste', () => {
    const { library, playlist, a, c } = setup()
    expect(shiftItem(library, a.id, -1)).toBe(false)
    shiftItem(library, a.id, 1)
    shiftItem(library, c.id, -1)
    expect(names(playlist)).toEqual(['Dossier[C,B]', 'A', 'D'])
  })
})

describe('sortPlaylist', () => {
  it('trie par nom, dossiers d’abord, en ignorant accents et casse', () => {
    const playlist = createPlaylist('Tri')
    addRadio(playlist, data('zébre'))
    addRadio(playlist, data('Éclair'))
    const f2 = addFolder(playlist, { name: 'Jazz', color: '#000000' })
    addRadio(playlist, data('ours'), f2.id)
    addRadio(playlist, data('Abeille'), f2.id)
    addFolder(playlist, { name: 'Blues', color: '#000000' })
    addRadio(playlist, data('avion'))
    sortPlaylist(playlist, 'name')
    expect(names(playlist)).toEqual(['Blues[]', 'Jazz[Abeille,ours]', 'avion', 'Éclair', 'zébre'])
  })

  it('trie par pays et par langue en français, les inconnus à la fin', () => {
    const playlist = createPlaylist('Tri')
    addRadio(playlist, data('Sans pays'))
    addRadio(playlist, data('Allemande', { country: 'DE', languages: ['de'] }))
    addRadio(playlist, data('Espagnole', { country: 'ES', languages: ['es'] }))
    addRadio(playlist, data('Française', { country: 'FR', languages: ['fr'] }))
    sortPlaylist(playlist, 'country')
    expect(names(playlist)).toEqual(['Allemande', 'Espagnole', 'Française', 'Sans pays'])
    sortPlaylist(playlist, 'language')
    // allemand, espagnol, français
    expect(names(playlist)).toEqual(['Allemande', 'Espagnole', 'Française', 'Sans pays'])
  })

  it('trie par genre', () => {
    const playlist = createPlaylist('Tri')
    addRadio(playlist, data('R1', { tags: ['rock'] }))
    addRadio(playlist, data('R2', { tags: ['jazz', 'soul'] }))
    addRadio(playlist, data('R3'))
    sortPlaylist(playlist, 'genre')
    expect(names(playlist)).toEqual(['R2', 'R1', 'R3'])
  })
})

describe('playlists', () => {
  it('ne supprime pas la playlist active', () => {
    const { library, playlist, other } = setup()
    expect(removePlaylist(library, playlist.id)).toBe(false)
    expect(removePlaylist(library, other.id)).toBe(true)
    expect(library.playlists).toHaveLength(1)
  })

  it('fusionne sans doublons, avec bilan, et range dans le dossier de même nom', () => {
    const { library, playlist, other } = setup()
    addRadio(other, data('A'))
    addRadio(other, data('E'))
    const folder = addFolder(other, { name: 'dossier', color: '#000000' })
    addRadio(other, data('B'), folder.id)
    addRadio(other, data('F'), folder.id)
    const empty = addFolder(other, { name: 'Vide', color: '#000000' })
    addRadio(other, data('D'), empty.id)

    expect(mergePlaylist(playlist, other)).toEqual({ added: 2, skipped: 3 })
    expect(names(playlist)).toEqual(['A', 'Dossier[B,C,F]', 'D', 'E'])
    valid(library)
  })
})
