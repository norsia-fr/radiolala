import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import data from '@/data/liste-initiale.json'
import { newId } from './common'
import { createInitialLibrary, createInitialPlaylist } from './initialLibrary'
import {
  LibrarySchema,
  PlaylistTemplateSchema,
  duplicatePlaylist,
  findRadio,
  radiosOf,
  type Library,
  type Radio,
} from './library'

const radio = (overrides: Partial<Radio> = {}): Radio => ({
  kind: 'radio',
  id: newId(),
  name: 'Radio test',
  streamUrl: 'https://exemple.fr/flux.mp3',
  tags: [],
  languages: ['fr'],
  color: '#112233',
  ...overrides,
})

const firstPlaylist = (library: Library) => {
  const playlist = library.playlists[0]
  if (!playlist) throw new Error('bibliothèque vide')
  return playlist
}

describe('liste initiale', () => {
  it('respecte le schéma des modèles de playlist', () => {
    expect(v.safeParse(PlaylistTemplateSchema, data).issues).toBeUndefined()
  })

  it('donne une bibliothèque valide, sans logo et avec la langue des radios', () => {
    const library = createInitialLibrary()
    expect(v.safeParse(LibrarySchema, library).issues).toBeUndefined()
    const radios = [...radiosOf(firstPlaylist(library))].map((r) => r.radio)
    expect(radios).toHaveLength(76)
    expect(radios.every((r) => !('logo' in r) && !('favicon' in r))).toBe(true)
    expect(radios.filter((r) => r.languages.includes('fr')).length).toBeGreaterThan(60)
  })

  it('crée de nouveaux identifiants à chaque chargement', () => {
    const a = createInitialPlaylist()
    const b = createInitialPlaylist()
    const library: Library = { playlists: [a, b], activePlaylistId: a.id }
    expect(v.safeParse(LibrarySchema, library).issues).toBeUndefined()
  })
})

describe('LibrarySchema', () => {
  const valid = (): Library => {
    const playlist = createInitialPlaylist()
    return { playlists: [playlist], activePlaylistId: playlist.id }
  }

  it('refuse une playlist active inexistante', () => {
    expect(v.is(LibrarySchema, { ...valid(), activePlaylistId: newId() })).toBe(false)
  })

  it('refuse des identifiants en double', () => {
    const library = valid()
    const twin = radio()
    library.playlists[0]?.items.push(twin, { ...twin })
    expect(v.is(LibrarySchema, library)).toBe(false)
  })

  it('refuse les champs inconnus (format v2 ou fichier piégé)', () => {
    const library = valid()
    library.playlists[0]?.items.push({ ...radio(), logo: 'https://exemple.fr/l.png' } as Radio)
    expect(v.is(LibrarySchema, library)).toBe(false)
  })

  it('refuse une bibliothèque sans playlist', () => {
    expect(v.is(LibrarySchema, { playlists: [], activePlaylistId: newId() })).toBe(false)
  })

  it('normalise les genres (minuscules, sans doublon)', () => {
    const library = valid()
    library.playlists[0]?.items.push(radio({ tags: ['Jazz', 'jazz ', 'Soul'] }))
    const parsed = v.parse(LibrarySchema, library)
    const last = parsed.playlists[0]?.items.at(-1)
    expect(last?.kind === 'radio' && last.tags).toEqual(['jazz', 'soul'])
  })
})

describe('duplicatePlaylist', () => {
  it('fait une vraie copie, indépendante de l’original (anomalie v2 n° 1)', () => {
    const original = createInitialPlaylist()
    const copy = duplicatePlaylist(original, 'Copie')
    const library: Library = { playlists: [original, copy], activePlaylistId: original.id }
    expect(v.safeParse(LibrarySchema, library).issues).toBeUndefined()

    const copied = [...radiosOf(copy)][0]?.radio
    if (!copied) throw new Error('copie vide')
    copied.name = 'Renommée'
    copied.volume = 0.2
    expect([...radiosOf(original)].some((r) => r.radio.name === 'Renommée')).toBe(false)
    expect([...radiosOf(original)][0]?.radio.volume).toBeUndefined()
  })

  it('conserve le volume mémorisé dans la copie', () => {
    const playlist = createInitialPlaylist()
    playlist.items.push(radio({ volume: 0.4 }))
    const copy = duplicatePlaylist(playlist, 'Copie')
    const last = copy.items.at(-1)
    expect(last?.kind === 'radio' && last.volume).toBe(0.4)
  })
})

describe('findRadio', () => {
  it('trouve une radio dans un dossier, avec sa playlist', () => {
    const library = createInitialLibrary()
    const playlist = firstPlaylist(library)
    const inFolder = [...radiosOf(playlist)].find((r) => r.folder)
    if (!inFolder) throw new Error('liste initiale inattendue')
    const found = findRadio(library, inFolder.radio.id)
    expect(found?.playlist).toBe(playlist)
    expect(found?.folder).toBe(inFolder.folder)
  })

  it('ne trouve plus une radio supprimée (anomalie v2 n° 13)', () => {
    expect(findRadio(createInitialLibrary(), newId())).toBeUndefined()
  })
})
