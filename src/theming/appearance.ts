import { FONTS, type FontName, type Gradient, type Shape, type UiColors } from '@/domain/appearance'
import { perceivedLightness, readableTextColor } from '@/utils/color'

export type Scheme = 'light' | 'dark'

const TITLE_SIZES = [1.1, 1.4, 1.8, 2.2, 2.7]
const BUTTON_HEIGHTS = [2.5, 3, 3.75]
const GAPS = [0, 0.3, 0.6, 1]
const ROW_HEIGHTS = [2.2, 2.8, 3.6]
const NAME_SIZES = [0.95, 1.05, 1.15, 1.3, 1.5]
const LETTER_SPACINGS = [0, 0.04, 0.08, 0.14]
const GRADIENT_SIDES: Record<Exclude<Gradient, 'none'>, string> = {
  down: 'bottom',
  up: 'top',
  right: 'right',
  left: 'left',
}

/** voile clair → foncé posé sur la couleur de fond */
export function gradientImage(gradient: Gradient): string {
  if (gradient === 'none') return 'none'
  return `linear-gradient(to ${GRADIENT_SIDES[gradient]}, rgb(255 255 255 / 0.16), rgb(0 0 0 / 0.24))`
}

/** valeur d'un niveau (1 = premier élément, sauf base 0) */
function pick(list: number[], index: number): number {
  return list[Math.min(Math.max(index, 0), list.length - 1)] ?? 0
}

export function fontStack(font: FontName): string {
  return `'${font}', system-ui, sans-serif`
}

export function fontLabel(font: FontName): string {
  return FONTS[font]
}

/** clair au-delà d'une luminosité perçue de 0.6 */
export function schemeOf(pageBg: string): Scheme {
  return perceivedLightness(pageBg) > 0.6 ? 'light' : 'dark'
}

/** propriétés CSS de l'apparence, à poser sur :root */
export function appearanceTokens(colors: UiColors, shape: Shape): Record<string, string> {
  const scheme = schemeOf(colors.pageBg)
  const { player, list, names } = shape
  const title = pick(TITLE_SIZES, player.titleSize - 1)
  return {
    '--page-bg': colors.pageBg,
    '--page-fg': scheme === 'light' ? '#1b1c2a' : '#e8e8f0',
    '--player-bg': colors.playerBg,
    '--player-fg': colors.playerFg,
    '--player-title': colors.playerTitle,
    '--accent-fg': readableTextColor(colors.playerTitle),
    '--play-bg': colors.playBg,
    '--play-fg': colors.playFg,
    '--stop-bg': colors.stopBg,
    '--stop-fg': colors.stopFg,
    '--player-font': fontStack(player.font),
    '--player-font-size': `clamp(${(title * 0.78).toFixed(2)}rem, 5vw, ${String(title)}rem)`,
    '--player-weight': player.titleBold ? '700' : '400',
    '--player-radius': player.rounded ? '1rem' : '0',
    '--player-gradient': gradientImage(player.gradient),
    '--title-gap': `${String(player.titleGap)}px`,
    '--button-height': `${String(pick(BUTTON_HEIGHTS, player.buttonHeight - 1))}rem`,
    '--list-radius': list.rounded ? '0.5rem' : '0',
    '--list-gradient': gradientImage(list.gradient),
    '--list-gap': `${String(pick(GAPS, list.gap))}rem`,
    '--row-height': `${String(pick(ROW_HEIGHTS, list.rowHeight - 1))}rem`,
    '--row-align': list.centered ? 'center' : 'flex-start',
    '--row-text-align': list.centered ? 'center' : 'left',
    '--list-font': fontStack(names.font),
    '--list-font-size': `${String(pick(NAME_SIZES, names.size - 1))}rem`,
    '--list-weight': names.bold ? '700' : '400',
    '--folder-weight': names.folderBold ? '700' : '400',
    '--letter-spacing': `${String(pick(LETTER_SPACINGS, names.letterSpacing))}em`,
    // vide : on retombe sur la largeur de tokens.css
    '--content-width': list.fullWidth ? '100%' : '',
    '--name-shadow': names.shadow ? '1px 1px 2px var(--shadow-color, rgb(0 0 0 / 0.5))' : 'none',
  }
}

/** applique l'apparence par le CSSOM (permis par la CSP, contrairement aux styles en ligne) */
export function applyAppearance(
  colors: UiColors,
  shape: Shape,
  root: HTMLElement = document.documentElement,
): void {
  for (const [name, value] of Object.entries(appearanceTokens(colors, shape))) {
    root.style.setProperty(name, value)
  }
  const scheme = schemeOf(colors.pageBg)
  root.style.colorScheme = scheme
  root.dataset.scheme = scheme
}
