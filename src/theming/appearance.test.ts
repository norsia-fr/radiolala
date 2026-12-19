import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import {
  AppearanceSchema,
  defaultAppearance,
  defaultColors,
  defaultShape,
} from '@/domain/appearance'
import { appearanceTokens, applyAppearance, schemeOf } from './appearance'

describe('AppearanceSchema', () => {
  it('accepte l’apparence par défaut', () => {
    expect(v.safeParse(AppearanceSchema, defaultAppearance()).success).toBe(true)
  })

  it('refuse une police inconnue, un niveau hors bornes ou une palette incomplète', () => {
    const font = defaultAppearance()
    ;(font.shape.names as { font: string }).font = 'Comic Sans'
    expect(v.safeParse(AppearanceSchema, font).success).toBe(false)

    const size = defaultAppearance()
    size.shape.player.titleSize = 200
    expect(v.safeParse(AppearanceSchema, size).success).toBe(false)

    const palette = {
      ...defaultAppearance(),
      palettes: [
        { id: '7b6aca3d-dfa3-47dd-9f57-820b04c3f339', name: 'Courte', colors: ['#000000'] },
      ],
    }
    expect(v.safeParse(AppearanceSchema, palette).success).toBe(false)
  })
})

describe('jetons', () => {
  it('déduit le mode clair ou sombre du fond de page', () => {
    expect(schemeOf('#04051a')).toBe('dark')
    expect(schemeOf('#f4f1e8')).toBe('light')
  })

  it('traduit la forme en propriétés CSS', () => {
    const shape = defaultShape()
    shape.player.buttonHeight = 60
    shape.player.titleSize = 40
    shape.list.centered = true
    shape.list.gap = 0
    shape.list.radius = 12
    shape.names.letterSpacing = -5
    shape.names.font = 'Rochester'
    const tokens = appearanceTokens(defaultColors(), shape)
    expect(tokens['--button-height']).toBe('3.75rem')
    expect(tokens['--row-align']).toBe('center')
    expect(tokens['--list-gap']).toBe('0rem')
    expect(tokens['--list-radius']).toBe('0.75rem')
    expect(tokens['--player-font-size']).toBe('clamp(1.9375rem, 5vw, 2.5rem)')
    expect(tokens['--letter-spacing']).toBe('-0.05em')
    expect(tokens['--list-font']).toBe("'Rochester', system-ui, sans-serif")
    expect(tokens['--page-fg']).toBe('#e8e8f0')
  })

  it('pose les propriétés et le mode sur la racine', () => {
    const root = document.createElement('div')
    applyAppearance({ ...defaultColors(), pageBg: '#ffffff' }, defaultShape(), root)
    expect(root.style.getPropertyValue('--page-bg')).toBe('#ffffff')
    expect(root.style.getPropertyValue('--page-fg')).toBe('#1b1c2a')
    expect(root.dataset.scheme).toBe('light')
  })
})
