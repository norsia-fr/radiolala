import type { Shape, UiColors } from '@/domain/appearance'

export interface BuiltinPalette {
  key: string
  name: string
  colors: UiColors
  radios: string[]
}

export interface BuiltinStyle {
  key: string
  name: string
  shape: Shape
}

/** palettes complètes : interface et radios (reprises des thèmes et palettes de la v2) */
export const BUILTIN_PALETTES: BuiltinPalette[] = [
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
    radios: ['#0d6efd', '#0dcaf0', '#198754', '#ffc107', '#dc3545'],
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
    radios: ['#8ecae6', '#ffb703', '#90be6d', '#f28482', '#cdb4db'],
  },
  {
    key: 'coucher-de-soleil',
    name: 'Coucher de soleil',
    colors: {
      pageBg: '#1a0e08',
      playerBg: '#3a1a0a',
      playerFg: '#ffd9b3',
      playerTitle: '#ffa726',
      playBg: '#ff7f50',
      playFg: '#3a1a0a',
      stopBg: '#ff5722',
      stopFg: '#ffffff',
    },
    radios: ['#ff5722', '#ff7f50', '#ffa726', '#ffd54f', '#ffeb3b'],
  },
  {
    key: 'ocean',
    name: 'Océan',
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
    radios: ['#0d3b66', '#1d6fa5', '#2a9d8f', '#a8dadc', '#e0fbfc'],
  },
  {
    key: 'foret',
    name: 'Forêt',
    colors: {
      pageBg: '#0e1a12',
      playerBg: '#2d6a4f',
      playerFg: '#e9e6dc',
      playerTitle: '#e9c46a',
      playBg: '#52796f',
      playFg: '#dad7cd',
      stopBg: '#bc6c25',
      stopFg: '#ffffff',
    },
    radios: ['#2d6a4f', '#52796f', '#7c9a5c', '#a3b18a', '#dad7cd'],
  },
  {
    key: 'pastel',
    name: 'Pastel',
    colors: {
      pageBg: '#fff5f7',
      playerBg: '#fad2e1',
      playerFg: '#5a5562',
      playerTitle: '#8a4f6d',
      playBg: '#c5dedd',
      playFg: '#41555a',
      stopBg: '#f7a1c4',
      stopFg: '#5a3a4a',
    },
    radios: ['#fde2e4', '#fad2e1', '#c5dedd', '#b8e0d2', '#dbcdf0'],
  },
  {
    key: 'vibrant',
    name: 'Vibrant',
    colors: {
      pageBg: '#0d0221',
      playerBg: '#240046',
      playerFg: '#e0c3fc',
      playerTitle: '#ffbe0b',
      playBg: '#3a86ff',
      playFg: '#ffffff',
      stopBg: '#ff006e',
      stopFg: '#ffffff',
    },
    radios: ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff'],
  },
  {
    key: 'monochrome',
    name: 'Monochrome',
    colors: {
      pageBg: '#1a1b26',
      playerBg: '#2b2d42',
      playerFg: '#d1d5db',
      playerTitle: '#a4a9b1',
      playBg: '#4a4e69',
      playFg: '#d1d5db',
      stopBg: '#7f8693',
      stopFg: '#ffffff',
    },
    radios: ['#2b2d42', '#4a4e69', '#7f8693', '#a4a9b1', '#d1d5db'],
  },
]

/** styles : la forme seule ; « boutons en bas » n'en fait pas partie (choix d'ergonomie) */
export const BUILTIN_STYLES: BuiltinStyle[] = [
  {
    key: 'neon',
    name: 'Néon',
    shape: {
      player: {
        font: 'Orbitron',
        titleSize: 3,
        titleBold: true,
        rounded: true,
        gradient: 'none',
        buttonsAtBottom: false,
        buttonHeight: 2,
        titleGap: 15,
      },
      list: {
        rounded: true,
        gradient: 'none',
        gap: 1,
        rowHeight: 2,
        centered: false,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'SourceSans',
        size: 3,
        letterSpacing: 0,
        bold: true,
        folderBold: true,
        shadow: false,
      },
    },
  },
  {
    key: 'sobre',
    name: 'Sobre',
    shape: {
      player: {
        font: 'SourceSans',
        titleSize: 3,
        titleBold: true,
        rounded: true,
        gradient: 'none',
        buttonsAtBottom: false,
        buttonHeight: 2,
        titleGap: 15,
      },
      list: {
        rounded: true,
        gradient: 'none',
        gap: 1,
        rowHeight: 2,
        centered: false,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'SourceSans',
        size: 3,
        letterSpacing: 0,
        bold: false,
        folderBold: false,
        shadow: false,
      },
    },
  },
  {
    key: 'elegant',
    name: 'Élégant',
    shape: {
      player: {
        font: 'Merriweather',
        titleSize: 3,
        titleBold: false,
        rounded: true,
        gradient: 'down',
        buttonsAtBottom: false,
        buttonHeight: 2,
        titleGap: 15,
      },
      list: {
        rounded: true,
        gradient: 'down',
        gap: 1,
        rowHeight: 2,
        centered: false,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'Merriweather',
        size: 3,
        letterSpacing: 0,
        bold: false,
        folderBold: false,
        shadow: true,
      },
    },
  },
  {
    key: 'net',
    name: 'Net',
    shape: {
      player: {
        font: 'Barlow',
        titleSize: 3,
        titleBold: true,
        rounded: false,
        gradient: 'down',
        buttonsAtBottom: false,
        buttonHeight: 2,
        titleGap: 15,
      },
      list: {
        rounded: false,
        gradient: 'none',
        gap: 1,
        rowHeight: 2,
        centered: true,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'Barlow',
        size: 4,
        letterSpacing: 0,
        bold: true,
        folderBold: true,
        shadow: false,
      },
    },
  },
  {
    key: 'retro',
    name: 'Rétro',
    shape: {
      player: {
        font: 'BungeeInline',
        titleSize: 3,
        titleBold: false,
        rounded: true,
        gradient: 'down',
        buttonsAtBottom: false,
        buttonHeight: 3,
        titleGap: 15,
      },
      list: {
        rounded: true,
        gradient: 'right',
        gap: 2,
        rowHeight: 2,
        centered: false,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'Boogaloo',
        size: 4,
        letterSpacing: 0,
        bold: false,
        folderBold: false,
        shadow: true,
      },
    },
  },
  {
    key: 'doux',
    name: 'Doux',
    shape: {
      player: {
        font: 'Fredoka',
        titleSize: 3,
        titleBold: false,
        rounded: true,
        gradient: 'none',
        buttonsAtBottom: false,
        buttonHeight: 2,
        titleGap: 15,
      },
      list: {
        rounded: true,
        gradient: 'none',
        gap: 2,
        rowHeight: 3,
        centered: true,
        info: 'left',
        fullWidth: false,
      },
      names: {
        font: 'Fredoka',
        size: 3,
        letterSpacing: 0,
        bold: false,
        folderBold: false,
        shadow: false,
      },
    },
  },
]
