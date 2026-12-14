import { describe, expect, it } from 'vitest'
import { readableTextColor } from './color'
import { formatDuration, formatListening, formatRelative } from './format'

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

describe('formatRelative', () => {
  // mercredi 16 décembre 2026, 15:00 (heure locale)
  const now = new Date(2026, 11, 16, 15, 0).getTime()
  const at = (...parts: [number, number, number, number, number]) => new Date(...parts).getTime()

  it.each([
    [now - 20_000, 'à l’instant'],
    [now - 5 * 60_000, 'il y a 5 min'],
    [at(2026, 11, 16, 9, 5), 'aujourd’hui 09:05'],
    [at(2026, 11, 15, 23, 59), 'hier 23:59'],
    [at(2026, 11, 10, 8, 0), 'jeudi 08:00'],
    [at(2026, 11, 9, 8, 0), '9 décembre 08:00'],
    [at(2025, 2, 3, 18, 0), '03/03/2025 18:00'],
  ])('%s → %s', (timestamp, expected) => {
    expect(formatRelative(timestamp, now)).toBe(expected)
  })
})

describe('formatListening', () => {
  it.each([
    [59, ''],
    [60, '1 min'],
    [3599, '59 min'],
    [3900, '1 h 05 min'],
    [90_000, '25 h 00 min'],
  ])('%s s → %s', (seconds, expected) => {
    expect(formatListening(seconds)).toBe(expected)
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
