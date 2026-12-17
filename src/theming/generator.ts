import { PALETTE_SIZE, type UiColors } from '@/domain/appearance'
import { contrastRatio, readableTextColor } from '@/utils/color'
import { hexToOklch, oklchToHex } from './oklch'

export const HARMONIES = ['mono', 'analogous', 'complementary', 'triadic'] as const
export type Harmony = (typeof HARMONIES)[number]
export type Ambiance = 'dark' | 'light'

export interface GeneratedPalette {
  colors: UiColors
  radios: string[]
}

const rotate = (hue: number, offset: number) => (((hue + offset) % 360) + 360) % 360
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/** teintes des 5 radios, et teinte d'accent (titre, Lecture), selon l'harmonie */
function hues(h: number, harmony: Harmony): { radios: number[]; accent: number } {
  switch (harmony) {
    case 'mono':
      return { radios: [h, h, h, h, h], accent: h }
    case 'analogous':
      return { radios: [-40, -20, 0, 20, 40].map((o) => rotate(h, o)), accent: rotate(h, 35) }
    case 'complementary':
      return { radios: [0, 180, 0, 180, 0].map((o) => rotate(h, o)), accent: rotate(h, 180) }
    case 'triadic':
      return { radios: [0, 120, 240, 0, 120].map((o) => rotate(h, o)), accent: rotate(h, 120) }
  }
}

/** éclaircit ou assombrit une couleur jusqu'au contraste voulu sur son fond */
export function ensureContrast(fg: string, bg: string, min: number): string {
  if (contrastRatio(fg, bg) >= min) return fg
  const { l, c, h } = hexToOklch(fg)
  const lighter = hexToOklch(bg).l < 0.6
  for (let step = 1; step <= 20; step++) {
    const candidate = oklchToHex(clamp(l + (lighter ? 1 : -1) * step * 0.05, 0, 1), c, h)
    if (contrastRatio(candidate, bg) >= min) return candidate
  }
  return readableTextColor(bg)
}

/** palette complète (interface + radios) à partir d'une couleur principale */
export function generatePalette(
  main: string,
  harmony: Harmony,
  ambiance: Ambiance,
): GeneratedPalette {
  const { l, c, h } = hexToOklch(main)
  const chroma = clamp(c, 0.06, 0.17)
  const { radios: radioHues, accent } = hues(h, harmony)
  const dark = ambiance === 'dark'

  const pageBg = dark ? oklchToHex(0.17, Math.min(chroma, 0.05), h) : oklchToHex(0.96, 0.015, h)
  const playerBg = dark
    ? oklchToHex(0.32, Math.min(chroma, 0.13), h)
    : oklchToHex(0.99, Math.min(chroma, 0.02), h)
  const playerFg = ensureContrast(
    dark ? oklchToHex(0.9, 0.03, h) : oklchToHex(0.38, 0.03, h),
    playerBg,
    4.5,
  )
  const playerTitle = ensureContrast(
    oklchToHex(dark ? 0.82 : 0.5, Math.max(chroma, 0.13), accent),
    playerBg,
    3,
  )
  const playBg = oklchToHex(dark ? 0.72 : 0.55, Math.max(chroma, 0.12), accent)
  const stopBg = oklchToHex(dark ? 0.6 : 0.55, 0.19, 27)

  const base = clamp(l, 0.45, 0.72)
  const steps = harmony === 'mono' ? [-0.15, -0.07, 0, 0.07, 0.15] : [0, 0.08, -0.06, 0.12, -0.1]
  const radios = radioHues.map((hue, i) =>
    oklchToHex(clamp(base + (steps[i] ?? 0), 0.3, 0.88), chroma, hue),
  )

  return {
    colors: {
      pageBg,
      playerBg,
      playerFg,
      playerTitle,
      playBg,
      playFg: readableTextColor(playBg),
      stopBg,
      stopFg: readableTextColor(stopBg),
    },
    radios: radios.slice(0, PALETTE_SIZE),
  }
}

export interface ContrastIssue {
  label: string
}

/** couples texte / fond peu lisibles dans les couleurs de l'interface */
export function contrastIssues(colors: UiColors): ContrastIssue[] {
  const checks: [string, string, string, number][] = [
    ['Titre sur le fond du player', colors.playerTitle, colors.playerBg, 3],
    ['Textes et boutons sur le fond du player', colors.playerFg, colors.playerBg, 4.5],
    ['Icône Lecture sur son bouton', colors.playFg, colors.playBg, 3],
    ['Icône Arrêt sur son bouton', colors.stopFg, colors.stopBg, 3],
  ]
  return checks
    .filter(([, fg, bg, min]) => contrastRatio(fg, bg) < min)
    .map(([label]) => ({ label }))
}
