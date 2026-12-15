import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { CustomThemeSchema } from '@/domain/appearance'
import { BUILTIN_PALETTES, BUILTIN_THEMES } from '@/data/themes'
import { sameLook } from '@/stores/appearance'
import { oklchToHex } from './oklch'
import { randomColors, randomPalette, randomShape } from './random'

const asTheme = (theme: object) => ({ id: '7b6aca3d-dfa3-47dd-9f57-820b04c3f339', ...theme })

describe('oklchToHex', () => {
  it('convertit et ramène dans le gamut sRGB', () => {
    expect(oklchToHex(1, 0, 0)).toBe('#ffffff')
    expect(oklchToHex(0, 0, 0)).toBe('#000000')
    expect(oklchToHex(0.628, 0.2577, 29.23)).toBe('#ff0000')
    expect(oklchToHex(0.9, 0.4, 140)).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('thèmes', () => {
  it('les thèmes intégrés respectent le schéma et sont tous différents', () => {
    for (const theme of BUILTIN_THEMES) {
      const { key: _key, ...rest } = theme
      expect(v.safeParse(CustomThemeSchema, asTheme(rest)).success).toBe(true)
    }
    const [first, ...others] = BUILTIN_THEMES
    expect(others.some((theme) => first && sameLook(theme, first))).toBe(false)
    expect(BUILTIN_PALETTES.every((p) => p.colors.length === 5)).toBe(true)
  })

  it('un thème au hasard est toujours valide et garde « boutons en bas »', () => {
    for (let i = 0; i < 50; i++) {
      const shape = randomShape(true)
      const theme = asTheme({ name: 'x', colors: randomColors(), shape, palette: randomPalette() })
      expect(v.safeParse(CustomThemeSchema, theme).success).toBe(true)
      expect(shape.player.buttonsAtBottom).toBe(true)
    }
  })
})
