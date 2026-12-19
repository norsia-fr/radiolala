import { expect, test } from '@playwright/test'

const settings = (lastSeenVersion: string | null) => ({
  version: 2,
  data: {
    volume: 0.7,
    lastRadioId: null,
    listHidden: false,
    historyEnabled: true,
    sleepTimer: { minutes: 30, fadeSeconds: 5, presets: [5, 15, 30, 60, 120], fadePresets: [0, 5] },
    lastSeenVersion,
  },
})

test('premier lancement : rien à annoncer, la version est retenue', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.library .row').first()).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('radiolala:settings') ?? ''))
    .toContain('"lastSeenVersion":"3.0.0')
})

test('après une mise à jour : les nouveautés depuis la version vue, une seule fois', async ({
  page,
}) => {
  await page.addInitScript(
    (value) => {
      if (!sessionStorage.getItem('vu')) {
        sessionStorage.setItem('vu', '1')
        localStorage.setItem('radiolala:settings', value)
      }
    },
    JSON.stringify(settings('2.0.1')),
  )
  await page.goto('/')
  const dialog = page.getByRole('dialog', { name: /les nouveautés$/ })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveText([
    /^Version 3\.0\.0/,
    /^Version 2\.0\.2/,
  ])
  await dialog.getByRole('button', { name: 'Fermer' }).click()
  await expect(dialog).toHaveCount(0)
  await page.waitForTimeout(600)
  await page.reload()
  await expect(page.locator('.library .row').first()).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('toutes les nouveautés depuis le pied du panneau Options', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('button', { name: /^Radiolala \d/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Nouveautés' })
  await expect(dialog.getByRole('heading', { name: /^Version 3\.0\.0/ })).toBeVisible()
  await expect(dialog.getByText('Première sortie publique.')).toBeAttached()
  await expect(page.getByRole('button', { name: 'Installer l’application' })).toHaveCount(0)
})

test('installer : le bouton suit l’invitation du navigateur', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  const install = page.getByRole('button', { name: 'Installer l’application' })
  await expect(install).toHaveCount(0)
  await page.evaluate(() => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: () => {
        document.body.dataset.prompted = 'oui'
        return Promise.resolve()
      },
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    })
    window.dispatchEvent(event)
  })
  await install.click()
  await expect(page.locator('body')).toHaveAttribute('data-prompted', 'oui')
  await expect(install).toHaveCount(0)
})
