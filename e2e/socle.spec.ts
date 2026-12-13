import { expect, test } from '@playwright/test'

test('la page se charge sans erreur ni violation de la CSP', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await expect(page).toHaveTitle('Radiolala')
  await expect(page.getByRole('heading', { name: 'Radiolala' })).toBeVisible()
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1)
  expect(errors).toEqual([])
})

test("l'application est installable (manifeste + service worker)", async ({ page }) => {
  await page.goto('/')
  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href')
  if (!manifestHref) throw new Error('Manifeste absent de la page')

  const manifest = (await (await page.request.get(manifestHref)).json()) as { name: string }
  expect(manifest.name).toBe('Radiolala')

  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(scope).toContain('localhost:4173')
})
