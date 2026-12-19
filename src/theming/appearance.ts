import { FONTS, type FontName, type Gradient, type Shape, type UiColors } from '@/domain/appearance'
import { perceivedLightness, readableTextColor } from '@/utils/color'

export type Scheme = 'light' | 'dark'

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

/** les réglages sont en px ; on pose des rem pour suivre la taille de texte choisie dans le navigateur */
const rem = (px: number) => `${String(px / 16)}rem`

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
    '--player-font-size': `clamp(${rem(Math.round(player.titleSize * 0.78))}, 5vw, ${rem(player.titleSize)})`,
    '--player-weight': player.titleBold ? '700' : '400',
    '--player-radius': rem(player.radius),
    '--player-gradient': gradientImage(player.gradient),
    '--title-gap-above': `${String(player.titleGapAbove)}px`,
    '--title-gap': `${String(player.titleGap)}px`,
    '--button-height': rem(player.buttonHeight),
    '--list-radius': rem(list.radius),
    '--list-gradient': gradientImage(list.gradient),
    '--list-gap': rem(list.gap),
    '--row-height': rem(list.rowHeight),
    '--row-align': list.centered ? 'center' : 'flex-start',
    '--row-text-align': list.centered ? 'center' : 'left',
    '--list-font': fontStack(names.font),
    '--list-font-size': rem(names.size),
    '--list-weight': names.bold ? '700' : '400',
    '--folder-weight': names.folderBold ? '700' : '400',
    '--letter-spacing': `${String(names.letterSpacing / 100)}em`,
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
