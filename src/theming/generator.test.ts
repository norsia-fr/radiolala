import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { PALETTE_SIZE, UiColorsSchema } from '@/domain/appearance'
import { contrastRatio } from '@/utils/color'
import { contrastIssues, ensureContrast, generatePalette, HARMONIES } from './generator'
import { hexToOklch, oklchToHex } from './oklch'

const MAINS = [
  '#ff0000',
  '#0d6efd',
  '#ffeb3b',
  '#20c997',
  '#6f42c1',
  '#808080',
  '#000000',
  '#ffffff',
]

describe('hexToOklch', () => {
  it('fait l’aller-retour avec oklchToHex', () => {
    for (const hex of MAINS) {
      const { l, c, h } = hexToOklch(hex)
      expect(oklchToHex(l, c, h)).toBe(hex)
    }
  })
})

describe('contrastRatio', () => {
  it('suit la définition WCAG', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1)
    expect(contrastRatio('#ffffff', '#000000')).toBe(contrastRatio('#000000', '#ffffff'))
  })
})

describe('ensureContrast', () => {
  it('garde une couleur déjà lisible', () => {
    expect(ensureContrast('#ffffff', '#000000', 4.5)).toBe('#ffffff')
  })

  it('éclaircit sur fond sombre et assombrit sur fond clair', () => {
    const onDark = ensureContrast('#303050', '#101010', 4.5)
    expect(contrastRatio(onDark, '#101010')).toBeGreaterThanOrEqual(4.5)
    const onLight = ensureContrast('#d0d0ff', '#fafafa', 4.5)
    expect(contrastRatio(onLight, '#fafafa')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('generatePalette', () => {
  it('donne des couleurs valides et lisibles pour toutes les combinaisons', () => {
    for (const main of MAINS) {
      for (const harmony of HARMONIES) {
        for (const ambiance of ['dark', 'light'] as const) {
          const { colors, radios } = generatePalette(main, harmony, ambiance)
          expect(v.is(UiColorsSchema, colors)).toBe(true)
          expect(radios).toHaveLength(PALETTE_SIZE)
          expect(radios.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true)
          expect(new Set(radios).size).toBe(PALETTE_SIZE)
          expect(contrastIssues(colors)).toEqual([])
        }
      }
    }
  })

  it('suit l’ambiance demandée', () => {
    const dark = generatePalette('#0d6efd', 'triadic', 'dark').colors
    const light = generatePalette('#0d6efd', 'triadic', 'light').colors
    expect(hexToOklch(dark.pageBg).l).toBeLessThan(0.3)
    expect(hexToOklch(light.pageBg).l).toBeGreaterThan(0.9)
  })

  it('garde la teinte principale dans les radios', () => {
    const { radios } = generatePalette('#0d6efd', 'mono', 'dark')
    const hue = hexToOklch('#0d6efd').h
    for (const color of radios) expect(Math.abs(hexToOklch(color).h - hue)).toBeLessThan(8)
  })
})

describe('contrastIssues', () => {
  it('signale un titre illisible', () => {
    const colors = generatePalette('#0d6efd', 'mono', 'dark').colors
    const issues = contrastIssues({ ...colors, playerTitle: colors.playerBg })
    expect(issues.map((i) => i.label)).toEqual(['Titre sur le fond du player'])
  })
})
