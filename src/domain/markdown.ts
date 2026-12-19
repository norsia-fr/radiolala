/** sous-ensemble de Markdown lu par l'appli (changelog, aide) : rien n'est interprété comme HTML */

/** un morceau de texte : gras (**…**) et code (`…`) seulement */
export interface Inline {
  text: string
  bold?: boolean
  code?: boolean
}

export type Block =
  /** puce, sous-puce, ou simple paragraphe */
  { kind: 'item' | 'sub' | 'text'; parts: Inline[] } | { kind: 'heading'; text: string }

export interface Section {
  title: string
  blocks: Block[]
}

export function parseInline(line: string): Inline[] {
  const parts: Inline[] = []
  const pattern = /\*\*(.+?)\*\*|`(.+?)`/g
  let last = 0
  for (const match of line.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: line.slice(last, match.index) })
    if (match[1] !== undefined) parts.push({ text: match[1], bold: true })
    else parts.push({ text: match[2] ?? '', code: true })
    last = match.index + match[0].length
  }
  if (last < line.length) parts.push({ text: line.slice(last) })
  return parts
}

/** découpe aux titres du niveau donné (2 = « ## ») ; les titres plus profonds deviennent des
 * intertitres, ce qui précède la première section est ignoré */
export function parseSections(markdown: string, level: number): Section[] {
  const sections: Section[] = []
  for (const line of markdown.split(/\r?\n/)) {
    const text = line.trim()
    const heading = /^(#+) (.+)$/.exec(text)
    if (heading) {
      const depth = heading[1]?.length ?? 0
      if (depth === level) sections.push({ title: heading[2] ?? '', blocks: [] })
      else if (depth > level)
        sections.at(-1)?.blocks.push({ kind: 'heading', text: heading[2] ?? '' })
      continue
    }
    const section = sections.at(-1)
    if (!section || !text || /^-{3,}$/.test(text)) continue
    const item = /^(\s*)- (.+)$/.exec(line)
    if (item) {
      const kind = (item[1] ?? '').length > 0 ? 'sub' : 'item'
      section.blocks.push({ kind, parts: parseInline(item[2] ?? '') })
    } else {
      section.blocks.push({ kind: 'text', parts: parseInline(text) })
    }
  }
  return sections
}
