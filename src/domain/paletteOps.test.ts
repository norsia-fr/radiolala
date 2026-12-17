import { describe, expect, it } from 'vitest'
import { newId } from './common'
import type { Folder, Playlist, Radio } from './library'
import {
  applyPalette,
  clearNameColors,
  fillColor,
  hasNameColors,
  paletteFromPlaylist,
  paletteSequence,
  replaceColors,
  restoreColors,
  snapshotColors,
} from './paletteOps'

const radio = (color = '#000000'): Radio => ({
  kind: 'radio',
  id: newId(),
  name: 'R',
  streamUrl: 'https://exemple.test/',
  tags: [],
  languages: [],
  color,
})

const folder = (radios: Radio[]): Folder => ({
  kind: 'folder',
  id: newId(),
  name: 'D',
  color: '#000000',
  radios,
})

const playlist = (items: Playlist['items']): Playlist => ({
  id: newId(),
  name: 'P',
  createdAt: 0,
  items,
})

const COLORS = ['#111111', '#222222', '#333333']

describe('paletteSequence', () => {
  it('dans l’ordre, à l’envers, en boucle', () => {
    expect(paletteSequence(COLORS, 4)).toEqual(['#111111', '#222222', '#333333', '#111111'])
    expect(paletteSequence(COLORS, 2, 'reverse')).toEqual(['#333333', '#222222'])
  })

  it('au hasard, jamais deux voisines identiques', () => {
    let seed = 0
    const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
    const sequence = paletteSequence(COLORS, 200, 'random', random)
    expect(sequence.every((color, i) => i === 0 || color !== sequence[i - 1])).toBe(true)
    expect(new Set(sequence).size).toBe(3)
  })
})

describe('applyPalette', () => {
  it('colore la liste ; un dossier repart de la couleur qui suit la sienne', () => {
    const inside = [radio(), radio()]
    const list = playlist([radio(), folder(inside), radio()])
    applyPalette(list, COLORS)
    expect(list.items.map((item) => item.color)).toEqual(['#111111', '#222222', '#333333'])
    expect(inside.map((r) => r.color)).toEqual(['#333333', '#111111'])
  })

  it('« Annuler » rend les couleurs d’avant', () => {
    const inside = [radio('#abcdef')]
    const list = playlist([radio('#123456'), folder(inside)])
    const snapshot = snapshotColors(list)
    applyPalette(list, COLORS)
    restoreColors(list, snapshot)
    expect(list.items[0]?.color).toBe('#123456')
    expect(inside[0]?.color).toBe('#abcdef')
  })

  it('refait une palette depuis les couleurs de la liste', () => {
    const list = playlist([radio('#aaaaaa'), folder([radio('#bbbbbb'), radio('#aaaaaa')])])
    expect(paletteFromPlaylist(list, 5)).toEqual(['#aaaaaa', '#000000', '#bbbbbb'])
  })

  it('une couleur pour toutes, noms automatiques, et Annuler rend aussi les noms', () => {
    const named = { ...radio('#123456'), nameColor: '#ff0000' }
    const inside = [radio()]
    const list = playlist([named, folder(inside)])
    const snapshot = snapshotColors(list)
    expect(hasNameColors(list)).toBe(true)
    fillColor(list, '#abcdef')
    clearNameColors(list)
    expect(list.items.every((item) => item.color === '#abcdef')).toBe(true)
    expect(inside[0]?.color).toBe('#abcdef')
    expect(hasNameColors(list)).toBe(false)
    restoreColors(list, snapshot)
    expect(list.items[0]).toMatchObject({ color: '#123456', nameColor: '#ff0000' })
    expect('nameColor' in (list.items[1] ?? {})).toBe(false)
  })
})

describe('replaceColors', () => {
  it('remplace rang pour rang, sans enchaîner, sans tenir compte de la casse', () => {
    const inside = [radio('#222222')]
    const list = playlist([radio('#111111'), folder(inside), radio('#ABCDEF'), radio('#333333')])
    replaceColors(list, ['#111111', '#222222', '#abcdef'], ['#222222', '#444444', '#555555'])
    expect(list.items.map((item) => item.color)).toEqual([
      '#222222',
      '#000000',
      '#555555',
      '#333333',
    ])
    expect(inside[0]?.color).toBe('#444444')
  })
})
