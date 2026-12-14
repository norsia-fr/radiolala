import { describe, expect, it } from 'vitest'
import { readableTextColor } from './color'
import { formatDuration } from './format'

describe('formatDuration', () => {
  it.each([
    [0, '00:00'],
    [65.9, '01:05'],
    [3600, '1:00:00'],
    [36_061, '10:01:01'],
    [-3, '00:00'],
  ])('%s s → %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})

describe('readableTextColor', () => {
  it.each([
    ['#ffffff', '#000000'],
    ['#ffc107', '#000000'],
    ['#000000', '#ffffff'],
    ['#0d6efd', '#ffffff'],
    ['#dc3545', '#ffffff'],
  ])('fond %s → texte %s', (background, expected) => {
    expect(readableTextColor(background)).toBe(expected)
  })
})
