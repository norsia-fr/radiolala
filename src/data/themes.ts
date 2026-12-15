import type { Shape, UiColors } from '@/domain/appearance'

export interface BuiltinPalette {
  key: string
  name: string
  colors: string[]
}

export interface BuiltinTheme {
  key: string
  name: string
  colors: UiColors
  shape: Shape
  palette: string[]
}

export const BUILTIN_PALETTES: BuiltinPalette[] = [
  {
    key: 'coucher-de-soleil',
    name: 'Coucher de soleil',
    colors: ['#ff5722', '#ff7f50', '#ffa726', '#ffd54f', '#ffeb3b'],
  },
  { key: 'ocean', name: 'Océan', colors: ['#0d3b66', '#1d6fa5', '#2a9d8f', '#a8dadc', '#e0fbfc'] },
  { key: 'foret', name: 'Forêt', colors: ['#2d6a4f', '#52796f', '#7c9a5c', '#a3b18a', '#dad7cd'] },
  {
    key: 'pastel',
    name: 'Pastel',
    colors: ['#fde2e4', '#fad2e1', '#c5dedd', '#b8e0d2', '#dbcdf0'],
  },
  {
    key: 'vibrant',
    name: 'Vibrant',
    colors: ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff'],
  },
  {
    key: 'monochrome',
    name: 'Monochrome',
    colors: ['#2b2d42', '#4a4e69', '#7f8693', '#a4a9b1', '#d1d5db'],
  },
]

const palette = (key: string) => BUILTIN_PALETTES.find((p) => p.key === key)?.colors ?? []

/** « boutons en bas » n'en fait pas partie : c'est un choix d'ergonomie, pas d'apparence */
export const BUILTIN_THEMES: BuiltinTheme[] = [
  {
    key: 'neon-nuit',
    name: 'Néon nuit',
    colors: {
      pageBg: '#04051a',
      playerBg: '#2e0264',
      playerFg: '#c8c8d4',
      playerTitle: '#ceb40d',
      playBg: '#55ace2',
      playFg: '#942424',
      stopBg: '#d11515',
      stopFg: '#ffffff',
    },
    shape: {
      player: {
        font: 'Orbitron',
        titleSize: 3,
        titleBold: true,
        rounded: true,
        gradient: 'none',
        buttonsAtBottom: false,
        buttonHeight: 2,
      },
      list: { rounded: true, gradient: 'none', gap: 1, rowHeight: 2, centered: false },
      names: { font: 'SourceSans', size: 3, bold: true, shadow: false },
    },
    palette: palette('vibrant'),
  },
  {
    key: 'lumiere-du-jour',
    name: 'Lumière du jour',
    colors: {
      pageBg: '#efece6',
      playerBg: '#fdfcf9',
      playerFg: '#4a4a58',
      playerTitle: '#c2410c',
      playBg: '#2563eb',
      playFg: '#ffffff',
      stopBg: '#dc2626',
      stopFg: '#ffffff',
    },
    shape: {
      player: {
        font: 'SourceSans',
        titleSize: 3,
        titleBold: true,
        rounded: true,
        gradient: 'none',
        buttonsAtBottom: false,
        buttonHeight: 2,
      },
      list: { rounded: true, gradient: 'none', gap: 1, rowHeight: 2, centered: false },
      names: { font: 'SourceSans', size: 3, bold: false, shadow: false },
    },
    palette: palette('pastel'),
  },
  {
    key: 'foret',
    name: 'Forêt',
    colors: {
      pageBg: '#0e1a12',
      playerBg: '#2d6a4f',
      playerFg: '#dad7cd',
      playerTitle: '#e9c46a',
      playBg: '#52796f',
      playFg: '#dad7cd',
      stopBg: '#bc6c25',
      stopFg: '#ffffff',
    },
    shape: {
      player: {
        font: 'Merriweather',
        titleSize: 3,
        titleBold: false,
        rounded: true,
        gradient: 'down',
        buttonsAtBottom: false,
        buttonHeight: 2,
      },
      list: { rounded: true, gradient: 'down', gap: 1, rowHeight: 2, centered: false },
      names: { font: 'Merriweather', size: 3, bold: false, shadow: true },
    },
    palette: palette('foret'),
  },
  {
    key: 'marine',
    name: 'Marine',
    colors: {
      pageBg: '#061a26',
      playerBg: '#0d3b66',
      playerFg: '#cfeefc',
      playerTitle: '#5ce1d0',
      playBg: '#1d6fa5',
      playFg: '#e0fbfc',
      stopBg: '#e76f51',
      stopFg: '#ffffff',
    },
    shape: {
      player: {
        font: 'Barlow',
        titleSize: 3,
        titleBold: true,
        rounded: false,
        gradient: 'down',
        buttonsAtBottom: false,
        buttonHeight: 2,
      },
      list: { rounded: false, gradient: 'none', gap: 1, rowHeight: 2, centered: true },
      names: { font: 'Barlow', size: 4, bold: true, shadow: false },
    },
    palette: palette('ocean'),
  },
]
