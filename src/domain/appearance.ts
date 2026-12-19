import * as v from 'valibot'
import { ColorSchema, IdSchema, nameSchema } from './common'

export const FONTS = {
  Anita: 'Anita',
  Barlow: 'Barlow',
  Boogaloo: 'Boogaloo',
  BungeeInline: 'Bungee',
  Fredoka: 'Fredoka',
  Merriweather: 'Merriweather',
  Mirza: 'Mirza',
  OpenSans: 'Open Sans',
  Orbitron: 'Orbitron',
  Rochester: 'Rochester',
  SourceSans: 'Source Sans',
} as const
export type FontName = keyof typeof FONTS

const FontSchema = v.picklist(Object.keys(FONTS) as FontName[])

/** sens du dégradé : du clair vers le foncé */
export const GRADIENTS = ['none', 'down', 'up', 'right', 'left'] as const
export type Gradient = (typeof GRADIENTS)[number]
const GradientSchema = v.picklist(GRADIENTS)
/** bornes des curseurs, en pixels (interlettrage : en % de la taille des lettres) */
export const RANGES = {
  titleSize: { min: 12, max: 80, unit: 'px' },
  titleGapAbove: { min: 0, max: 100, unit: 'px' },
  titleGap: { min: 0, max: 100, unit: 'px' },
  buttonHeight: { min: 28, max: 120, unit: 'px' },
  playerRadius: { min: 0, max: 80, unit: 'px' },
  rowHeight: { min: 24, max: 120, unit: 'px' },
  gap: { min: 0, max: 40, unit: 'px' },
  /** au-delà de la demi-hauteur d'une ligne, le navigateur s'arrête au demi-cercle */
  listRadius: { min: 0, max: 60, unit: 'px' },
  nameSize: { min: 10, max: 48, unit: 'px' },
  letterSpacing: { min: -5, max: 40, unit: '%' },
} as const
export type RangeName = keyof typeof RANGES

const range = (name: RangeName) =>
  v.pipe(v.number(), v.integer(), v.minValue(RANGES[name].min), v.maxValue(RANGES[name].max))

/** place du bouton « i » (fiche) dans chaque ligne */
export const INFO_POSITIONS = ['left', 'right', 'hidden'] as const
export type InfoPosition = (typeof INFO_POSITIONS)[number]

/** couleurs de l'interface ; texte de la page, panneaux et mode clair/sombre en sont déduits */
export const UiColorsSchema = v.strictObject({
  pageBg: ColorSchema,
  playerBg: ColorSchema,
  playerFg: ColorSchema,
  playerTitle: ColorSchema,
  playBg: ColorSchema,
  playFg: ColorSchema,
  stopBg: ColorSchema,
  stopFg: ColorSchema,
})
export type UiColors = v.InferOutput<typeof UiColorsSchema>

export const ShapeSchema = v.strictObject({
  player: v.strictObject({
    font: FontSchema,
    titleSize: range('titleSize'),
    titleBold: v.boolean(),
    radius: range('playerRadius'),
    gradient: GradientSchema,
    buttonsAtBottom: v.boolean(),
    buttonHeight: range('buttonHeight'),
    /** espace entre les icônes du haut et le titre */
    titleGapAbove: range('titleGapAbove'),
    /** espace entre le titre et les boutons Lecture / Arrêt (sauf boutons en bas) */
    titleGap: range('titleGap'),
  }),
  list: v.strictObject({
    radius: range('listRadius'),
    gradient: GradientSchema,
    gap: range('gap'),
    rowHeight: range('rowHeight'),
    centered: v.boolean(),
    info: v.picklist(INFO_POSITIONS),
    /** sur grand écran, player et liste occupent toute la largeur */
    fullWidth: v.boolean(),
  }),
  names: v.strictObject({
    font: FontSchema,
    size: range('nameSize'),
    letterSpacing: range('letterSpacing'),
    /** gras des noms de radios, et des noms de dossiers */
    bold: v.boolean(),
    folderBold: v.boolean(),
    shadow: v.boolean(),
  }),
})
export type Shape = v.InferOutput<typeof ShapeSchema>

export const PALETTE_SIZE = 5
export const PaletteColorsSchema = v.pipe(
  v.array(ColorSchema),
  v.length(PALETTE_SIZE, `${String(PALETTE_SIZE)} couleurs attendues`),
)

/** palette complète : couleurs de l'interface et des radios */
export const CustomPaletteSchema = v.strictObject({
  id: IdSchema,
  name: nameSchema(60),
  colors: UiColorsSchema,
  radios: PaletteColorsSchema,
})
export type CustomPalette = v.InferOutput<typeof CustomPaletteSchema>

/** style : la forme seule, sans aucune couleur */
export const CustomStyleSchema = v.strictObject({
  id: IdSchema,
  name: nameSchema(60),
  shape: ShapeSchema,
})
export type CustomStyle = v.InferOutput<typeof CustomStyleSchema>

/** ordre d'application des couleurs de radios */
export const PALETTE_ORDERS = ['forward', 'reverse', 'random'] as const
export type PaletteOrder = (typeof PALETTE_ORDERS)[number]

/** palettes, et styles, personnels au plus */
export const MAX_PRESETS = 50

export const AppearanceSchema = v.strictObject({
  colors: UiColorsSchema,
  /** couleurs de radios de la palette en cours (la liste, elle, peut avoir été retouchée) */
  radios: PaletteColorsSchema,
  radioOrder: v.picklist(PALETTE_ORDERS),
  shape: ShapeSchema,
  palettes: v.pipe(v.array(CustomPaletteSchema), v.maxLength(MAX_PRESETS)),
  styles: v.pipe(v.array(CustomStyleSchema), v.maxLength(MAX_PRESETS)),
})
export type Appearance = v.InferOutput<typeof AppearanceSchema>

/** couleurs de départ : palette « Néon nuit » */
export function defaultColors(): UiColors {
  return {
    pageBg: '#04051a',
    playerBg: '#2e0264',
    playerFg: '#c8c8d4',
    playerTitle: '#ceb40d',
    playBg: '#55ace2',
    playFg: '#942424',
    stopBg: '#d11515',
    stopFg: '#ffffff',
  }
}

export function defaultRadios(): string[] {
  return ['#0d6efd', '#0dcaf0', '#198754', '#ffc107', '#dc3545']
}

export function defaultShape(): Shape {
  return {
    player: {
      font: 'Orbitron',
      titleSize: 29,
      titleBold: true,
      radius: 16,
      gradient: 'none',
      buttonsAtBottom: false,
      buttonHeight: 48,
      titleGapAbove: 8,
      titleGap: 15,
    },
    list: {
      radius: 8,
      gradient: 'none',
      gap: 5,
      rowHeight: 45,
      centered: false,
      info: 'left',
      fullWidth: false,
    },
    names: {
      font: 'SourceSans',
      size: 18,
      letterSpacing: 0,
      bold: true,
      folderBold: true,
      shadow: false,
    },
  }
}

export function defaultAppearance(): Appearance {
  return {
    colors: defaultColors(),
    radios: defaultRadios(),
    radioOrder: 'forward',
    shape: defaultShape(),
    palettes: [],
    styles: [],
  }
}

/** préférences d'ergonomie (boutons en bas, « i », pleine largeur) : un style n'y touche pas */
export function withErgonomics(shape: Shape, from: Shape): Shape {
  return {
    ...shape,
    player: { ...shape.player, buttonsAtBottom: from.player.buttonsAtBottom },
    list: { ...shape.list, info: from.list.info, fullWidth: from.list.fullWidth },
  }
}
