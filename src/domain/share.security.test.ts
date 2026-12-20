import { describe, expect, it } from 'vitest'
import { defaultAppearance } from './appearance'
import { readShareFile } from './share'

/** un fichier valide, à abîmer ensuite */
function base(): Record<string, unknown> {
  return {
    app: 'radiolala',
    format: 3,
    exportedAt: 0,
    playlists: [
      {
        name: 'Piège',
        items: [
          {
            kind: 'radio',
            name: 'Radio',
            streamUrl: 'https://exemple.fr/flux.mp3',
            tags: [],
            languages: [],
            color: '#112233',
          },
          {
            kind: 'folder',
            name: 'Dossier',
            color: '#445566',
            radios: [],
          },
        ],
      },
    ],
    appearance: (({ colors, radios, radioOrder, shape }) => ({
      colors,
      radios,
      radioOrder,
      shape,
    }))(defaultAppearance()),
  }
}

type Patch = (file: any) => void // eslint-disable-line @typescript-eslint/no-explicit-any

const status = (patch: Patch | string) => {
  if (typeof patch === 'string') return readShareFile(patch).status
  const file = base()
  patch(file)
  return readShareFile(JSON.stringify(file)).status
}

describe('import : fichiers piégés', () => {
  it('le fichier de base est accepté', () => {
    expect(status(() => undefined)).toBe('ok')
  })

  it.each<[string, Patch | string]>([
    ['__proto__ en tête', '{"__proto__":{"pollue":1},' + JSON.stringify(base()).slice(1)],
    [
      '__proto__ dans une radio',
      JSON.stringify(base()).replace('"kind":"radio",', '"kind":"radio","__proto__":{"pollue":1},'),
    ],
    ['constructor dans le style', (f) => (f.appearance.shape.constructor = { prototype: {} })],
    ['flux javascript:', (f) => (f.playlists[0].items[0].streamUrl = 'javascript:alert(1)')],
    [
      'flux avec espaces + javascript:',
      (f) => (f.playlists[0].items[0].streamUrl = '  javascript:alert(1)'),
    ],
    [
      'flux data:',
      (f) => (f.playlists[0].items[0].streamUrl = 'data:text/html,<script>1</script>'),
    ],
    ['flux file:', (f) => (f.playlists[0].items[0].streamUrl = 'file:///etc/passwd')],
    [
      'flux avec identifiant',
      (f) => (f.playlists[0].items[0].streamUrl = 'https://bbc.co.uk@piege.fr/flux.mp3'),
    ],
    ['site avec mot de passe', (f) => (f.playlists[0].items[0].homepage = 'https://a:b@piege.fr/')],
    ['site javascript:', (f) => (f.playlists[0].items[0].homepage = 'JavaScript:alert(1)')],
    ['couleur CSS piégée', (f) => (f.playlists[0].items[0].color = 'red;background:url(//x)')],
    ['couleur d’interface piégée', (f) => (f.appearance.colors.pageBg = '#000000;}body{x')],
    ['police inconnue', (f) => (f.appearance.shape.names.font = 'Arial;}*{display:none')],
    ['taille hors bornes', (f) => (f.appearance.shape.player.titleSize = 1e9)],
    ['taille non entière', (f) => (f.appearance.shape.player.titleSize = 20.5)],
    ['taille en texte', (f) => (f.appearance.shape.player.titleSize = '20px')],
    ['nom invisible', (f) => (f.playlists[0].name = '\u200b\u202e\u0000 \u200d')],
    ['date absurde', (f) => (f.exportedAt = 1e300)],
    ['nom trop long', (f) => (f.playlists[0].name = 'x'.repeat(81))],
    ['description trop longue', (f) => (f.playlists[0].items[0].description = 'x'.repeat(1001))],
    ['identifiant imposé', (f) => (f.playlists[0].items[0].id = crypto.randomUUID())],
    ['volume imposé', (f) => (f.playlists[0].items[0].volume = 1)],
    ['champ inconnu', (f) => (f.playlists[0].items[0].onclick = 'alert(1)')],
    [
      'dossier dans un dossier',
      (f) => f.playlists[0].items[1].radios.push({ ...f.playlists[0].items[1], radios: [] }),
    ],
    ['type inconnu', (f) => (f.playlists[0].items[0].kind = 'script')],
    ['playlists en objet', (f) => (f.playlists = { length: 1, 0: f.playlists[0] })],
    ['trop de playlists', (f) => (f.playlists = Array.from({ length: 101 }, () => f.playlists[0]))],
    ['pays piégé', (f) => (f.playlists[0].items[0].country = '<b>')],
    ['autre application', (f) => (f.app = 'autre')],
    ['ancien format', (f) => (f.format = 2)],
    ['JSON invalide', '{"app":"radiolala",'],
    ['pas un objet', '[1,2,3]'],
    ['imbrication profonde', '['.repeat(100_000) + ']'.repeat(100_000)],
  ])('refuse : %s', (_label, patch) => {
    expect(status(patch)).toBe('incompatible')
    expect(({} as Record<string, unknown>).pollue).toBeUndefined()
  })

  it('refuse un fichier trop gros sans le lire', () => {
    expect(status('x'.repeat(5_000_001))).toBe('too-big')
  })

  it('du HTML dans un nom reste du texte (jamais interprété : pas de v-html)', () => {
    const html = '<img src=x onerror=alert(1)>'
    const file = base()
    ;(file.playlists as { name: string }[]).forEach((p) => (p.name = html))
    const read = readShareFile(JSON.stringify(file))
    expect(read.status === 'ok' && read.file.playlists?.[0]?.name).toBe(html)
  })

  it('retire les caractères invisibles ou inversés, garde les retours à la ligne', () => {
    const file = base()
    const radio = (file.playlists as { items: Record<string, unknown>[] }[])[0]?.items[0]
    if (radio) {
      radio.name = 'abc\u202egnp.exe\u0000\tfin'
      radio.description = 'ligne 1\r\nligne\u200b 2\u0007'
      radio.tags = ['jazz\u200f']
    }
    const read = readShareFile(JSON.stringify(file))
    const item = read.status === 'ok' ? read.file.playlists?.[0]?.items[0] : undefined
    expect(item).toMatchObject({
      name: 'abcgnp.exe fin',
      description: 'ligne 1\nligne 2',
      tags: ['jazz'],
    })
  })

  it('garde les émojis composés', () => {
    const file = base()
    ;(file.playlists as { name: string }[]).forEach((p) => (p.name = '👩‍🎤 Rock'))
    const read = readShareFile(JSON.stringify(file))
    expect(read.status === 'ok' && read.file.playlists?.[0]?.name).toBe('👩‍🎤 Rock')
  })
})
