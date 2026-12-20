import { describe, expect, it } from 'vitest'
import { safeUrl } from './safeUrl'

describe('safeUrl', () => {
  it('accepte les adresses http et https', () => {
    expect(safeUrl('https://www.radiofrance.fr/fip')).toBe('https://www.radiofrance.fr/fip')
    expect(safeUrl('  http://exemple.org/flux.mp3 ')).toBe('http://exemple.org/flux.mp3')
  })

  it('refuse les schémas dangereux', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('JaVaScRiPt:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(safeUrl('vbscript:msgbox(1)')).toBeNull()
    expect(safeUrl('https://bbc.co.uk@piege.fr/')).toBeNull()
  })

  it('refuse les valeurs qui ne sont pas des adresses', () => {
    expect(safeUrl('')).toBeNull()
    expect(safeUrl('pas une adresse')).toBeNull()
    expect(safeUrl(undefined)).toBeNull()
    expect(safeUrl(42)).toBeNull()
  })
})
