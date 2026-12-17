function toLinear(channel: number): number {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** luminosité perçue (L d'OKLab, de 0 à 1) d'une couleur #rrggbb */
export function perceivedLightness(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16)))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
}

// Le contraste WCAG 2 pur choisit le noir sur les couleurs moyennes (bleu, rouge vifs) alors
// que le blanc y est plus lisible ; un seuil sur la luminosité perçue suit mieux l'œil.
/** ombre portée qui détache un texte : sombre sous un texte clair, claire sous un texte foncé */
export function shadowFor(textColor: string): string {
  return perceivedLightness(textColor) > 0.6 ? 'rgb(0 0 0 / 0.5)' : 'rgb(255 255 255 / 0.5)'
}

export function readableTextColor(background: string): '#000000' | '#ffffff' {
  return perceivedLightness(background) > 0.65 ? '#000000' : '#ffffff'
}

function relativeLuminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** rapport de contraste WCAG 2 (1 à 21) */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}
