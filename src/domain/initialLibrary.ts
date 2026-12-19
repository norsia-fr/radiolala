import * as v from 'valibot'
import data from '@/data/liste-initiale.json'
import {
  PlaylistTemplateSchema,
  playlistFromTemplate,
  type Library,
  type Playlist,
} from './library'

export function createInitialPlaylist(now = Date.now()): Playlist {
  return playlistFromTemplate(v.parse(PlaylistTemplateSchema, data), now)
}

export function createInitialLibrary(now = Date.now()): Library {
  const playlist = createInitialPlaylist(now)
  return { playlists: [playlist], activePlaylistId: playlist.id }
}

const withoutIds = (value: unknown) =>
  JSON.stringify(value, (key, data: unknown) => (key === 'id' ? undefined : data))

/** la liste initiale, intacte (même nom, mêmes radios, mêmes couleurs) */
export function isInitialPlaylist(playlist: Playlist): boolean {
  const initial = createInitialPlaylist()
  return playlist.name === initial.name && withoutIds(playlist.items) === withoutIds(initial.items)
}
