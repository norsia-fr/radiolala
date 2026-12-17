/** installation courante : le service worker qui contrôle cette page (aucun en http hors localhost) */
export async function appRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator)) return undefined
  return navigator.serviceWorker.getRegistration()
}

/** caches de Radiolala pour cette installation : préfixe workbox (cacheId) + portée */
export const isOwnCache = (name: string, scope: string) =>
  name.startsWith('radiolala-') && name.endsWith(scope)

/** vide le cache de l'application et retire son service worker, sans toucher aux données ni aux
 * autres applications de la même origine ; l'appli se réinstalle au rechargement */
export async function clearAppCache(): Promise<void> {
  const registration = await appRegistration()
  if (!registration) return
  if ('caches' in window) {
    const names = await caches.keys()
    await Promise.all(
      names
        .filter((name) => isOwnCache(name, registration.scope))
        .map((name) => caches.delete(name)),
    )
  }
  await registration.unregister()
}
