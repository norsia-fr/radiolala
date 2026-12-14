const regions = new Intl.DisplayNames('fr', { type: 'region' })
const languages = new Intl.DisplayNames('fr', { type: 'language' })

function displayName(names: Intl.DisplayNames, code: string): string {
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}

export function countryName(code: string): string {
  return displayName(regions, code)
}

export function languageName(code: string): string {
  return displayName(languages, code)
}

export const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })
