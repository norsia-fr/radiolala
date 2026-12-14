import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { ColorSchema, HttpUrlSchema, IdSchema, newId } from './common'

describe('newId', () => {
  it('produit des UUID v4 valides et distincts', () => {
    const ids = Array.from({ length: 200 }, newId)
    expect(new Set(ids).size).toBe(200)
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
      expect(v.is(IdSchema, id)).toBe(true)
    }
  })
})

describe('ColorSchema', () => {
  it('accepte #rrggbb et le met en minuscules', () => {
    expect(v.parse(ColorSchema, '#AbCdEf')).toBe('#abcdef')
  })
  it.each(['red', '#abc', '#abcdef80', 'abcdef', ''])('refuse %s', (value) => {
    expect(v.is(ColorSchema, value)).toBe(false)
  })
})

describe('HttpUrlSchema', () => {
  it('accepte http et https', () => {
    expect(v.is(HttpUrlSchema, 'https://exemple.fr/flux.mp3')).toBe(true)
    expect(v.is(HttpUrlSchema, 'http://exemple.fr:8000/;')).toBe(true)
  })
  it.each(['javascript:alert(1)', 'data:audio/mp3;base64,AA', 'ftp://exemple.fr', 'exemple.fr'])(
    'refuse %s',
    (value) => {
      expect(v.is(HttpUrlSchema, value)).toBe(false)
    },
  )
})
