/** OKLCH (l 0–1, c ≥ 0, h en degrés) → #rrggbb ; la chroma est réduite jusqu'à tenir dans sRGB */
export function oklchToHex(l: number, c: number, h: number): string {
  let chroma = Math.max(c, 0)
  for (let i = 0; i < 30; i++) {
    const rgb = oklchToLinearRgb(l, chroma, h)
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005) || chroma < 0.001) return toHex(rgb)
    chroma *= 0.9
  }
  return toHex(oklchToLinearRgb(l, 0, h))
}

function oklchToLinearRgb(l: number, c: number, h: number): [number, number, number] {
  const rad = (h * Math.PI) / 180
  const a = c * Math.cos(rad)
  const b = c * Math.sin(rad)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
}

function toHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((linear) => {
        const v = Math.min(Math.max(linear, 0), 1)
        const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
        return Math.round(srgb * 255)
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}
