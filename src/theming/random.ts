import {
  FONTS,
  GRADIENTS,
  PALETTE_SIZE,
  type FontName,
  type Shape,
  type UiColors,
} from '@/domain/appearance'
import { readableTextColor } from '@/utils/color'
import { oklchToHex } from './oklch'

type Random = () => number

const pickOne = <T>(list: readonly T[], random: Random): T =>
  list[Math.floor(random() * list.length)] as T
const between = (min: number, max: number, random: Random) => min + random() * (max - min)
const rotate = (hue: number, offset: number) => (((hue + offset) % 360) + 360) % 360

/** couleurs d'interface harmonieuses autour d'une teinte : sombre le plus souvent, parfois claire */
export function randomColors(random: Random = Math.random, hue = random() * 360): UiColors {
  const accent = rotate(hue, pickOne([150, 180, 210], random))
  const play = rotate(hue, pickOne([-40, 40, 120], random))
  const light = random() < 0.25
  const pageBg = light ? oklchToHex(0.95, 0.015, hue) : oklchToHex(0.17, 0.04, hue)
  const playerBg = light ? oklchToHex(0.99, 0.01, hue) : oklchToHex(0.32, 0.12, hue)
  const playBg = oklchToHex(light ? 0.55 : 0.72, 0.14, play)
  const stopBg = oklchToHex(light ? 0.55 : 0.6, 0.19, rotate(25, between(-10, 10, random)))
  return {
    pageBg,
    playerBg,
    playerFg: light ? oklchToHex(0.38, 0.03, hue) : oklchToHex(0.88, 0.03, hue),
    playerTitle: light ? oklchToHex(0.5, 0.16, accent) : oklchToHex(0.82, 0.15, accent),
    playBg,
    playFg: readableTextColor(playBg),
    stopBg,
    stopFg: readableTextColor(stopBg),
  }
}

/** palette de liste : teintes réparties autour d'une teinte de départ */
export function randomRadios(random: Random = Math.random, hue = random() * 360): string[] {
  const spread = pickOne([20, 35, 72], random)
  const lightness = between(0.45, 0.75, random)
  return Array.from({ length: PALETTE_SIZE }, (_, i) =>
    oklchToHex(lightness + (i % 2) * 0.06, 0.15, rotate(hue, i * spread)),
  )
}

/** palette complète au hasard : interface et radios partent de la même teinte */
export function randomPalette(random: Random = Math.random) {
  const hue = random() * 360
  return { colors: randomColors(random, hue), radios: randomRadios(random, rotate(hue, 30)) }
}

/** style au hasard ; l'ergonomie est reprise de `current` */
export function randomShape(current: Shape, random: Random = Math.random): Shape {
  const fonts = Object.keys(FONTS) as FontName[]
  const bool = () => random() < 0.5
  const bold = bool()
  const whole = (min: number, max: number) => Math.round(between(min, max, random))
  return {
    player: {
      font: pickOne(fonts, random),
      titleSize: whole(22, 40),
      titleBold: bool(),
      radius: pickOne([0, 8, 16, 32], random),
      gradient: pickOne(GRADIENTS, random),
      buttonsAtBottom: current.player.buttonsAtBottom,
      buttonHeight: whole(40, 64),
      titleGapAbove: pickOne([4, 8, 12], random),
      titleGap: pickOne([8, 12, 15, 20], random),
    },
    list: {
      radius: pickOne([0, 4, 8, 14, 60], random),
      gradient: pickOne(GRADIENTS, random),
      gap: pickOne([0, 2, 5, 10, 16], random),
      rowHeight: whole(34, 60),
      centered: bool(),
      info: current.list.info,
      fullWidth: current.list.fullWidth,
    },
    names: {
      font: pickOne(fonts, random),
      size: whole(16, 22),
      letterSpacing: pickOne([0, 0, 4, 8], random),
      bold,
      folderBold: random() < 0.8 ? bold : !bold,
      shadow: bool(),
    },
  }
}
