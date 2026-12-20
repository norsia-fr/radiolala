import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { wav } from './audio'

async function setup(page: Page) {
  const playlistId = randomUUID()
  const library = {
    version: 1,
    data: {
      playlists: [
        {
          id: playlistId,
          name: 'Tests',
          createdAt: 0,
          items: [
            {
              kind: 'radio',
              id: randomUUID(),
              name: 'Radio Test',
              streamUrl: 'https://flux.exemple.test/ok.wav',
              tags: [],
              languages: [],
              color: '#0d6efd',
              nameColor: '#ff0000',
            },
          ],
        },
      ],
      activePlaylistId: playlistId,
    },
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('radiolala:library')) {
      localStorage.setItem('radiolala:library', value)
    }
  }, JSON.stringify(library))
  const audio = wav(30)
  await page.route('https://flux.exemple.test/**', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/wav', body: audio }),
  )
  await page.goto('/')
}

const undoButton = (page: Page) => page.getByRole('button', { name: 'Annuler', exact: true })
const redoButton = (page: Page) => page.getByRole('button', { name: 'Rétablir', exact: true })
/** les retouches rapprochées forment une seule étape : on laisse passer le délai de regroupement */
const nextStep = (page: Page) => page.waitForTimeout(600)
async function undoAll(page: Page) {
  while (await undoButton(page).isVisible()) await undoButton(page).click()
}

/** les choix progressifs du panneau : section, puis outil ou groupe */
async function choose(page: Page, ...names: string[]) {
  const section = page.getByRole('region', { name: 'Apparence' })
  for (const name of names) await section.getByRole('button', { name, exact: true }).click()
}

const rootVar = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n), name)

test('retouches : couleurs, style, boutons en bas, mémorisés', async ({ page }) => {
  await setup(page)
  await page.locator('.row-main', { hasText: 'Radio Test' }).click()
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  const firstName = page.locator('.row-main').first()

  await choose(page, 'Couleurs', 'Retoucher')
  await section.getByLabel('Fond de la page').fill('#f4f1e8')
  await expect.poll(() => rootVar(page, '--page-bg')).toBe('#f4f1e8')
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')

  await choose(page, 'Style', 'Noms')
  const font = section.getByRole('group', { name: 'Police', exact: true })
  await font.getByTitle('Rochester').click()
  await expect(font.getByRole('radio', { name: 'Rochester' })).toBeChecked()
  await expect
    .poll(() => firstName.evaluate((el) => getComputedStyle(el).fontFamily))
    .toContain('Rochester')

  await section.getByRole('switch', { name: 'Ombre portée' }).check()
  await expect
    .poll(() => firstName.evaluate((el) => getComputedStyle(el).textShadow))
    .not.toBe('none')

  await choose(page, 'Player')
  await section.getByRole('group', { name: 'Dégradé' }).getByTitle('Dégradé vers la gauche').click()
  await expect
    .poll(() => page.locator('.player').evaluate((el) => getComputedStyle(el).backgroundImage))
    .toContain('linear-gradient(to left')
  await choose(page, 'Affichage')
  await section.getByRole('switch', { name: 'Boutons Lecture et Arrêt en bas de l’écran' }).check()
  await expect(page.locator('html')).toHaveClass(/bottom-buttons/)
  const viewport = page.viewportSize()
  const box = await page.locator('.player .buttons').boundingBox()
  expect(box && viewport && box.y + box.height).toBeGreaterThan((viewport?.height ?? 0) - 2)

  await page.getByRole('button', { name: 'Arrêt', exact: true }).click()
  await page.waitForTimeout(600)
  await page.reload()
  await expect.poll(() => rootVar(page, '--page-bg')).toBe('#f4f1e8')
  await expect(page.locator('html')).toHaveClass(/bottom-buttons/)
  const stored = await page.evaluate(() => localStorage.getItem('radiolala:appearance') ?? '')
  expect(stored).toContain('"font":"Rochester"')
  expect(stored).toContain('"gradient":"left"')
})

test('noms : curseurs (interlettrage, taille, arrondi), gras des radios et des dossiers', async ({
  page,
}) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  await choose(page, 'Style', 'Noms')
  await section.getByRole('slider', { name: 'Interlettrage' }).fill('14')
  await expect(section.getByText('14 %')).toBeVisible()
  await expect.poll(() => rootVar(page, '--letter-spacing')).toBe('0.14em')
  await expect
    .poll(() =>
      page
        .locator('.row-main')
        .first()
        .evaluate((el) => getComputedStyle(el).letterSpacing),
    )
    .not.toBe('normal')
  await section.getByRole('slider', { name: 'Taille', exact: true }).fill('30')
  await expect.poll(() => rootVar(page, '--list-font-size')).toBe('1.875rem')
  await choose(page, 'Liste')
  await section.getByRole('slider', { name: 'Coins arrondis' }).fill('60')
  await expect
    .poll(() =>
      page
        .locator('.library .row')
        .first()
        .evaluate((el) => {
          const { borderTopLeftRadius } = getComputedStyle(el)
          return parseFloat(borderTopLeftRadius) >= el.getBoundingClientRect().height / 2
        }),
    )
    .toBe(true)
  await choose(page, 'Noms')
  await section.getByRole('switch', { name: 'Dossiers en gras' }).uncheck()
  await expect.poll(() => rootVar(page, '--folder-weight')).toBe('400')
  await expect.poll(() => rootVar(page, '--list-weight')).toBe('700')
})

test('player : espace sous le titre, sans objet avec les boutons en bas', async ({ page }) => {
  await setup(page)
  await page.locator('.row-main', { hasText: 'Radio Test' }).click()
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  await choose(page, 'Style', 'Player')
  const gap = section.getByRole('slider', { name: /Espace sous le titre/ })
  const distance = () =>
    page.evaluate(() => {
      const title = document.querySelector('.player .title')?.getBoundingClientRect()
      const buttons = document.querySelector('.player .buttons')?.getBoundingClientRect()
      return Math.round((buttons?.top ?? 0) - (title?.bottom ?? 0))
    })
  await expect.poll(distance).toBe(15)
  const above = () =>
    page.evaluate(() => {
      const top = document.querySelector('.player .top')?.getBoundingClientRect()
      const title = document.querySelector('.player .title')?.getBoundingClientRect()
      return Math.round((title?.top ?? 0) - (top?.bottom ?? 0))
    })
  await expect.poll(above).toBe(8)
  await section.getByRole('slider', { name: 'Espace au-dessus du titre' }).fill('30')
  await expect.poll(above).toBe(30)
  await gap.fill('40')
  await expect(section.getByText('40 px')).toBeVisible()
  await expect.poll(distance).toBe(40)

  await choose(page, 'Affichage')
  await section.getByRole('switch', { name: 'Boutons Lecture et Arrêt en bas de l’écran' }).check()
  await choose(page, 'Style')
  await expect(section.getByRole('button', { name: 'Player', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(gap).toHaveCount(0)
})

test('affichage : « i » à droite ou masqué (fiches fermées)', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  await choose(page, 'Affichage')
  const info = section.getByRole('group', { name: 'Bouton « i » des fiches' })
  const row = page.locator('.library .row').first()

  await info.getByTitle('À droite').click()
  await expect(row.locator('.row-main + .row-icon')).toHaveAccessibleName('Fiche de Radio Test')

  await info.getByTitle('Masqué').click()
  await expect(row.locator('.row-icon')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await row.locator('.row-main').click({ button: 'right' })
  await expect(page.getByRole('dialog', { name: 'Radio Test' })).toHaveCount(0)
})

test('affichage : pleine largeur et liste masquée', async ({ page }) => {
  await setup(page)
  const width = () => page.locator('.library').evaluate((el) => el.getBoundingClientRect().width)
  const narrow = await width()
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  await choose(page, 'Affichage')
  await section.getByRole('switch', { name: 'Player et liste sur toute la largeur' }).check()
  await expect.poll(width).toBeGreaterThan(narrow + 100)

  await section.getByRole('switch', { name: /Masquer la liste/ }).check()
  await expect(page.getByRole('region', { name: 'Liste des radios' })).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.player')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Liste des radios' })).toHaveCount(0)
})

test('couleurs : palettes complètes, ordre, annuler, enregistrer, outils', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  const row = page.locator('.library .row').first()
  const css = (prop: 'backgroundColor' | 'color') =>
    row.evaluate((el, p) => getComputedStyle(el)[p], prop)

  await expect(section.getByRole('button', { name: 'Couleurs Néon nuit' })).toHaveCount(0)
  await choose(page, 'Couleurs')
  await expect(section.getByRole('button', { name: 'Couleurs Néon nuit' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(section.getByTitle('Dans l’ordre inverse')).toHaveCount(0)
  await choose(page, 'Retoucher')
  await section.getByTitle('Dans l’ordre inverse').click()
  await expect.poll(() => css('backgroundColor')).toBe('rgb(220, 53, 69)')
  await expect(section.getByRole('button', { name: 'Mélanger à nouveau' })).toHaveCount(0)
  await nextStep(page)
  await section.getByRole('button', { name: 'Couleurs Pastel' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')
  await expect.poll(() => css('backgroundColor')).toBe('rgb(219, 205, 240)')
  await expect(section.getByRole('button', { name: 'Couleurs Pastel' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await undoButton(page).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
  await expect.poll(() => css('backgroundColor')).toBe('rgb(220, 53, 69)')
  await redoButton(page).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')
  await undoButton(page).click()
  await expect(redoButton(page)).toBeVisible()
  await section.getByTitle('Au hasard', { exact: true }).click()
  await expect(section.getByRole('button', { name: 'Mélanger à nouveau' })).toBeVisible()

  await section.getByRole('button', { name: 'Couleurs Forêt' }).click()
  await section.getByRole('button', { name: 'Au hasard' }).first().click()
  await expect(section.getByRole('button', { name: 'Couleurs Forêt' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )

  await section.getByRole('button', { name: 'Enregistrer ces couleurs' }).click()
  await page.getByLabel('Nom de la palette').fill('La mienne')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  const mine = section.getByRole('button', { name: 'Couleurs La mienne', exact: true })
  await expect(mine).toBeFocused()
  await expect(mine).toHaveAttribute('aria-pressed', 'true')
  await expect(section.getByRole('button', { name: 'Enregistrer ces couleurs' })).toHaveCount(0)
  await section.getByRole('button', { name: 'Renommer couleurs La mienne' }).click()
  await page.getByLabel('Nom de la palette').fill('La nôtre')
  await page.getByRole('button', { name: 'Renommer', exact: true }).click()
  await section.getByRole('button', { name: 'Supprimer couleurs La nôtre' }).click()
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(section.locator('.preset', { hasText: /La n/ })).toHaveCount(0)

  await section.getByLabel('Couleur pour toutes les radios').fill('#00ff00')
  await section.getByRole('button', { name: 'Même couleur pour toutes' }).click()
  await expect.poll(() => css('backgroundColor')).toBe('rgb(0, 255, 0)')
  await expect.poll(() => css('color')).toBe('rgb(255, 0, 0)')
  await section.getByRole('button', { name: 'Noms en couleur automatique' }).click()
  await expect.poll(() => css('color')).toBe('rgb(0, 0, 0)')
  await expect(section.getByRole('button', { name: 'Noms en couleur automatique' })).toHaveCount(0)
})

test('générateur et retouches : en direct, annuler, rétablir, alerte de lisibilité', async ({
  page,
}) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  const row = page.locator('.library .row').first()
  const background = () => row.evaluate((el) => getComputedStyle(el).backgroundColor)
  const neon = section.getByRole('button', { name: 'Couleurs Néon nuit' })

  await choose(page, 'Couleurs', 'Créer')
  await expect(neon).toHaveAttribute('aria-pressed', 'true')
  await section.getByLabel('Couleur principale').fill('#ff0000')
  await expect(neon).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(background).not.toBe('rgb(13, 110, 253)')
  await section.getByRole('group', { name: 'Harmonie' }).getByTitle('Trio').click()
  await section.getByRole('group', { name: 'Ambiance' }).getByTitle('Claire').click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')

  await undoAll(page)
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
  await expect(neon).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(background).toBe('rgb(13, 110, 253)')
  while (await redoButton(page).isVisible()) await redoButton(page).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')
  await undoAll(page)
  await expect(neon).toHaveAttribute('aria-pressed', 'true')

  await choose(page, 'Retoucher')
  await section.getByLabel('Couleur de radio 1').fill('#123456')
  await expect.poll(background).toBe('rgb(18, 52, 86)')
  await expect(section.getByRole('list', { name: 'Couleurs peu lisibles' })).toHaveCount(0)
  await section.getByLabel('Titre et accents').fill('#2e0264')
  await expect(section.getByText('Peu lisible : titre sur le fond du player')).toBeVisible()
  await undoAll(page)
  await expect.poll(background).toBe('rgb(13, 110, 253)')
  await expect(section.getByRole('list', { name: 'Couleurs peu lisibles' })).toHaveCount(0)
  await expect(neon).toHaveAttribute('aria-pressed', 'true')
})

test('style : choisir, annuler, enregistrer ; les couleurs ne bougent pas', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })
  await choose(page, 'Style')
  const pageBg = () => rootVar(page, '--page-bg')
  const before = await pageBg()

  await expect(section.getByRole('button', { name: 'Style Néon' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await section.getByRole('button', { name: 'Style Élégant' }).click()
  await expect.poll(() => rootVar(page, '--list-font')).toContain('Merriweather')
  expect(await pageBg()).toBe(before)
  await undoButton(page).click()
  await expect.poll(() => rootVar(page, '--list-font')).toContain('SourceSans')

  await section.getByRole('button', { name: 'Au hasard' }).click()
  await expect(section.getByRole('button', { name: 'Style Néon' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  expect(await pageBg()).toBe(before)
  await section.getByRole('button', { name: 'Enregistrer ce style' }).click()
  await page.getByLabel('Nom du style').fill('Le mien')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(section.getByRole('button', { name: 'Style Le mien', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
