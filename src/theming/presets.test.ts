import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { CustomPaletteSchema, CustomStyleSchema, defaultShape } from '@/domain/appearance'
import { BUILTIN_PALETTES, BUILTIN_STYLES } from '@/data/presets'
import { sameColors, sameShape } from '@/stores/appearance'
import { contrastIssues } from './generator'
import { oklchToHex } from './oklch'
import { randomPalette, randomShape } from './random'

const ID = '7b6aca3d-dfa3-47dd-9f57-820b04c3f339'

describe('oklchToHex', () => {
  it('convertit et ramène dans le gamut sRGB', () => {
    expect(oklchToHex(1, 0, 0)).toBe('#ffffff')
    expect(oklchToHex(0, 0, 0)).toBe('#000000')
    expect(oklchToHex(0.628, 0.2577, 29.23)).toBe('#ff0000')
    expect(oklchToHex(0.9, 0.4, 140)).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('palettes et styles intégrés', () => {
  it('sont lisibles', () => {
    for (const palette of BUILTIN_PALETTES) {
      expect({ name: palette.name, issues: contrastIssues(palette.colors) }).toEqual({
        name: palette.name,
        issues: [],
      })
    }
  })

  it('respectent le schéma et sont tous différents', () => {
    for (const { key: _key, ...palette } of BUILTIN_PALETTES) {
      expect(v.safeParse(CustomPaletteSchema, { id: ID, ...palette }).success).toBe(true)
    }
    for (const { key: _key, ...style } of BUILTIN_STYLES) {
      expect(v.safeParse(CustomStyleSchema, { id: ID, ...style }).success).toBe(true)
    }
    BUILTIN_PALETTES.forEach((a, i) => {
      BUILTIN_PALETTES.slice(i + 1).forEach((b) => {
        expect(sameColors(a.colors, b.colors)).toBe(false)
      })
    })
    BUILTIN_STYLES.forEach((a, i) => {
      BUILTIN_STYLES.slice(i + 1).forEach((b) => {
        expect(sameShape(a.shape, b.shape)).toBe(false)
      })
    })
  })
})

describe('au hasard', () => {
  it('palette et style toujours valides ; ergonomie conservée', () => {
    const current = defaultShape()
    current.player.buttonsAtBottom = true
    current.list.info = 'right'
    current.list.fullWidth = true
    for (let i = 0; i < 50; i++) {
      const palette = { id: ID, name: 'x', ...randomPalette() }
      expect(v.safeParse(CustomPaletteSchema, palette).success).toBe(true)
      const shape = randomShape(current)
      expect(v.safeParse(CustomStyleSchema, { id: ID, name: 'x', shape }).success).toBe(true)
      expect(shape.player.buttonsAtBottom).toBe(true)
      expect(shape.list).toMatchObject({ info: 'right', fullWidth: true })
    }
  })
})
