import * as v from 'valibot'
import {
  MAX_PRESETS,
  PALETTE_ORDERS,
  PaletteColorsSchema,
  ShapeSchema,
  UiColorsSchema,
  type Appearance,
  type CustomPalette,
  type CustomStyle,
} from './appearance'
import { cloneData, nameSchema, newId, TimestampSchema } from './common'
import {
  MAX_PLAYLISTS,
  PlaylistTemplateSchema,
  playlistFromTemplate,
  type Library,
  type Playlist,
  type PlaylistTemplate,
} from './library'

/** au-delà, ce n'est pas un fichier de Radiolala raisonnable */
export const MAX_FILE_BYTES = 5_000_000

const PaletteTemplateSchema = v.strictObject({
  name: nameSchema(60),
  colors: UiColorsSchema,
  radios: PaletteColorsSchema,
})
const StyleTemplateSchema = v.strictObject({ name: nameSchema(60), shape: ShapeSchema })

export const SharedAppearanceSchema = v.strictObject({
  colors: UiColorsSchema,
  radios: PaletteColorsSchema,
  radioOrder: v.picklist(PALETTE_ORDERS),
  shape: ShapeSchema,
})
export type SharedAppearance = v.InferOutput<typeof SharedAppearanceSchema>

/** fichier de partage v3 : sans identifiants (recréés à l'import) ni volumes (propres à l'appareil) */
export const ShareFileSchema = v.pipe(
  v.strictObject({
    app: v.literal('radiolala'),
    format: v.literal(3),
    exportedAt: TimestampSchema,
    playlists: v.optional(v.pipe(v.array(PlaylistTemplateSchema), v.maxLength(MAX_PLAYLISTS))),
    appearance: v.optional(SharedAppearanceSchema),
    palettes: v.optional(v.pipe(v.array(PaletteTemplateSchema), v.maxLength(MAX_PRESETS))),
    styles: v.optional(v.pipe(v.array(StyleTemplateSchema), v.maxLength(MAX_PRESETS))),
  }),
  v.check(
    (file) =>
      Boolean(
        file.playlists?.length || file.appearance || file.palettes?.length || file.styles?.length,
      ),
    'Fichier vide',
  ),
)
export type ShareFile = v.InferOutput<typeof ShareFileSchema>

export interface ExportChoice {
  playlists: readonly Playlist[]
  appearance: boolean
  palettes: boolean
  styles: boolean
}

function playlistTemplate(playlist: Playlist): PlaylistTemplate {
  const radio = <T extends { id: unknown; volume?: unknown }>(r: T) => {
    const { id: _id, volume: _volume, ...data } = r
    return data
  }
  return {
    name: playlist.name,
    items: playlist.items.map((item) => {
      if (item.kind === 'radio') return radio(item)
      const { id: _id, radios, ...folder } = item
      return { ...folder, radios: radios.map(radio) }
    }),
  }
}

export function buildShareFile(
  appearance: Appearance,
  choice: ExportChoice,
  now = Date.now(),
): ShareFile {
  const file: ShareFile = { app: 'radiolala', format: 3, exportedAt: now }
  if (choice.playlists.length) file.playlists = choice.playlists.map(playlistTemplate)
  if (choice.appearance) {
    const { colors, radios, radioOrder, shape } = appearance
    file.appearance = cloneData({ colors, radios, radioOrder, shape })
  }
  if (choice.palettes && appearance.palettes.length) {
    file.palettes = appearance.palettes.map(({ name, colors, radios }) =>
      cloneData({ name, colors, radios }),
    )
  }
  if (choice.styles && appearance.styles.length) {
    file.styles = appearance.styles.map(({ name, shape }) => cloneData({ name, shape }))
  }
  return file
}

export function shareFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `radiolala-${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

export type ReadResult = { status: 'ok'; file: ShareFile } | { status: 'too-big' | 'incompatible' }

/** lit le texte d'un fichier : validation stricte, rien d'approximatif */
export function readShareFile(text: string): ReadResult {
  if (text.length > MAX_FILE_BYTES) return { status: 'too-big' }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { status: 'incompatible' }
  }
  const result = v.safeParse(ShareFileSchema, data)
  return result.success ? { status: 'ok', file: result.output } : { status: 'incompatible' }
}

export interface ImportChoice {
  /** rangs des playlists du fichier à importer */
  playlists: readonly number[]
  appearance: boolean
  palettes: boolean
  styles: boolean
}

export interface ImportReport {
  playlists: number
  /** playlists laissées de côté faute de place */
  playlistsSkipped: number
  appearance: boolean
  palettes: number
  styles: number
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** un nom déjà pris reçoit un numéro : « Jazz (2) » */
function freeName(name: string, taken: readonly string[]): string {
  if (!taken.includes(name)) return name
  for (let i = 2; ; i++) {
    const candidate = `${name.slice(0, 74)} (${String(i)})`
    if (!taken.includes(candidate)) return candidate
  }
}

/** ajoute le contenu choisi : playlists nouvelles (pas de fusion), palettes et styles sans
 * doublon exact ; « boutons en bas » reste une préférence de l'appareil */
export function importShareFile(
  file: ShareFile,
  choice: ImportChoice,
  library: Library,
  appearance: Appearance,
  now = Date.now(),
): ImportReport {
  const report: ImportReport = {
    playlists: 0,
    playlistsSkipped: 0,
    appearance: false,
    palettes: 0,
    styles: 0,
  }

  for (const index of choice.playlists) {
    const template = file.playlists?.[index]
    if (!template) continue
    if (library.playlists.length >= MAX_PLAYLISTS) {
      report.playlistsSkipped++
      continue
    }
    const playlist = playlistFromTemplate(template, now)
    playlist.name = freeName(
      playlist.name,
      library.playlists.map((p) => p.name),
    )
    library.playlists.push(playlist)
    report.playlists++
  }

  if (choice.appearance && file.appearance) {
    const buttonsAtBottom = appearance.shape.player.buttonsAtBottom
    const { colors, radios, radioOrder, shape } = cloneData(file.appearance)
    Object.assign(appearance, { colors, radios, radioOrder, shape })
    appearance.shape.player.buttonsAtBottom = buttonsAtBottom
    report.appearance = true
  }

  if (choice.palettes) {
    for (const palette of file.palettes ?? []) {
      if (appearance.palettes.length >= MAX_PRESETS) break
      const exists = appearance.palettes.some(
        (p) =>
          p.name === palette.name &&
          same(p.colors, palette.colors) &&
          same(p.radios, palette.radios),
      )
      if (exists) continue
      const created: CustomPalette = { id: newId(), ...cloneData(palette) }
      appearance.palettes.push(created)
      report.palettes++
    }
  }

  if (choice.styles) {
    for (const style of file.styles ?? []) {
      if (appearance.styles.length >= MAX_PRESETS) break
      const exists = appearance.styles.some(
        (s) => s.name === style.name && same(s.shape, style.shape),
      )
      if (exists) continue
      const created: CustomStyle = { id: newId(), ...cloneData(style) }
      appearance.styles.push(created)
      report.styles++
    }
  }

  return report
}

const count = (n: number, one: string, many: string) => `${String(n)} ${n > 1 ? many : one}`

/** « 2 playlists, l'apparence et 3 palettes » */
export function describeReport(report: ImportReport): string {
  const parts = [
    report.playlists ? count(report.playlists, 'playlist', 'playlists') : '',
    report.appearance ? 'l’apparence' : '',
    report.palettes ? count(report.palettes, 'palette', 'palettes') : '',
    report.styles ? count(report.styles, 'style', 'styles') : '',
  ].filter(Boolean)
  if (parts.length === 0) {
    return report.playlistsSkipped
      ? `Rien d’importé : ${String(MAX_PLAYLISTS)} playlists au plus.`
      : 'Rien de nouveau à importer : tout était déjà là.'
  }
  const last = parts.pop() ?? ''
  const list = parts.length ? `${parts.join(', ')} et ${last}` : last
  const skipped = report.playlistsSkipped
    ? ` (${count(report.playlistsSkipped, 'playlist laissée', 'playlists laissées')} de côté : ${String(MAX_PLAYLISTS)} au plus)`
    : ''
  return `Importé : ${list}${skipped}.`
}
