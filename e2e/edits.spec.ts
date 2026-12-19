import { expect, test } from '@playwright/test'

test('annuler / rétablir dans les options seulement : playlists comprises, au clavier aussi', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  const panel = page.getByRole('complementary', { name: 'Options' })
  const undo = panel.getByRole('button', { name: 'Annuler', exact: true })
  const redo = panel.getByRole('button', { name: 'Rétablir', exact: true })
  await expect(undo).toHaveCount(0)
  await expect(redo).toHaveCount(0)

  await page.getByRole('tab', { name: 'Playlists' }).click()
  await panel.getByRole('button', { name: 'Nouvelle playlist' }).click()
  await panel.getByLabel('Nom de la nouvelle playlist').fill('Vide')
  await panel.getByRole('button', { name: 'Créer', exact: true }).click()
  await page.waitForTimeout(600)
  await panel.getByRole('button', { name: 'Afficher' }).click()
  await expect(page.locator('.empty-playlist')).toBeVisible()
  await expect(undo).toBeVisible()
  await expect(redo).toBeHidden()

  await undo.click()
  await expect(page.locator('.empty-playlist')).toHaveCount(0)
  await expect(panel.getByText('Vide', { exact: true })).toBeVisible()
  await undo.click()
  await expect(panel.getByText('Vide', { exact: true })).toHaveCount(0)
  await expect(undo).toBeHidden()
  await expect(redo).toBeVisible()
  await redo.click()
  await redo.click()
  await expect(page.locator('.empty-playlist')).toBeVisible()

  await panel.getByRole('tab', { name: 'Playlists' }).focus()
  await page.keyboard.press('Control+z')
  await expect(page.locator('.empty-playlist')).toHaveCount(0)
  await page.keyboard.press('Control+Shift+z')
  await expect(page.locator('.empty-playlist')).toBeVisible()

  await page.keyboard.press('Control+z')
  await expect(page.locator('.empty-playlist')).toHaveCount(0)
  await expect(redo).toBeVisible()

  await panel.getByRole('button', { name: 'Fermer options' }).click()
  await page
    .getByRole('button', { name: /^Fiche de / })
    .first()
    .click()
  await page.getByRole('button', { name: 'Modifier' }).click()
  const dialog = page.getByRole('dialog', { name: 'Modifier la radio' })
  await dialog.getByLabel('Nom').fill('Renommée dans sa fiche')
  await dialog.getByRole('button', { name: 'Enregistrer' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await expect(page.getByText('Renommée dans sa fiche')).toBeVisible()
  await expect(undo).toHaveCount(0)
  await expect(redo).toHaveCount(0)
})
