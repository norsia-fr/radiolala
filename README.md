<div align="center">

<img src="public/icones/icon-radiolala-192.png" alt="Radiolala" width="120" height="120">

# Radiolala

**Lecteur de webradios minimaliste, personnalisable et respectueux de votre vie privée.**

[![Licence : GPL-3.0](https://img.shields.io/badge/Licence-GPL--3.0-blue.svg)](LICENSE)
![Vue 3](https://img.shields.io/badge/Vue-3-42b883.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8.svg)

[**▶ Essayer la démo**](https://norsia-fr.github.io/radiolala)

</div>

---

<p align="center">
  <img src="docs/screenshots/radiolala.webp" alt="La liste des radios, un dossier ouvert" width="240">
  <img src="docs/screenshots/radiolala-options.webp" alt="Le panneau Options, choix d'une palette" width="240">
  <img src="docs/screenshots/radiolala-light.webp" alt="Une apparence claire, autre palette et autre style" width="240">
</p>

## Présentation

Radiolala est une application web (PWA) pour écouter, organiser et personnaliser ses radios en ligne. L'interface reste simple : une liste de radios et un player, avec des options qui ne montrent que ce qui sert, un choix après l'autre.

Installable sur ordinateur, tablette ou smartphone, elle fonctionne ensuite comme une application classique, y compris hors connexion pour son interface.

## 🔒 Vie privée

**Radiolala ne collecte rien et n'envoie aucune donnée personnelle.**

- Aucun compte, aucune inscription.
- Aucun serveur, aucun backend : tout fonctionne dans votre navigateur.
- Vos playlists, votre apparence, votre historique et vos réglages restent **sur votre appareil** (stockage local du navigateur).
- Aucun traceur, aucune publicité, aucune télémétrie.

Les seules requêtes réseau sortantes sont :

- les **flux audio** des radios que vous écoutez (directement vers leurs serveurs) ;
- l'**API [Radio-Browser](https://www.radio-browser.info/)**, uniquement quand vous cherchez une radio ou en écoutez un résultat.

## Fonctionnalités

- 🎵 **Lecture de webradios** (dont les flux HLS), reconnexion automatique, commandes du casque et de l'écran verrouillé
- 📂 **Playlists et dossiers**, réorganisés par glisser-déposer (au doigt comme à la souris)
- 🔎 **Recherche** de radios dans l'annuaire Radio-Browser, avec filtres et écoute avant l'ajout
- 🎨 **Apparence** en deux réglages indépendants : les **couleurs** (palettes, générateur, alerte de lisibilité) et le **style** (polices, tailles, arrondis, dégradés), plus des préférences d'**affichage**
- ↩️ **Annuler / Rétablir** pour tout ce qui se règle dans les options
- ⏲️ **Arrêt programmé** avec fondu de fin
- 🕘 **Historique** des radios écoutées, avec le temps d'écoute
- 🔊 **Volume mémorisé par radio**
- 🔁 **Export / import** de playlists, couleurs et styles dans un fichier `.json`, vérifié strictement à l'import
- 📱 **Installable** (PWA), mises à jour jamais imposées pendant l'écoute

## Stack technique

- [Vue 3](https://vuejs.org/) (`<script setup>`) et [TypeScript](https://www.typescriptlang.org/) strict
- [Pinia](https://pinia.vuejs.org/) : gestion d'état
- [Valibot](https://valibot.dev/) : validation des données stockées et importées
- [hls.js](https://github.com/video-dev/hls.js) : flux HLS, chargé seulement si nécessaire
- [Vite](https://vite.dev/) et [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) : build et service worker
- [Vitest](https://vitest.dev/) et [Playwright](https://playwright.dev/) : tests unitaires et de bout en bout
- Aucune bibliothèque d'interface : composants et styles maison, polices sous licence libre

## Développement

Prérequis : [Node.js](https://nodejs.org/) 24.

```bash
git clone https://github.com/norsia-fr/radiolala.git
cd radiolala
npm install
npm run dev
```

L'application est alors disponible sur `http://localhost:5173`.

| Commande            | Rôle                                                   |
| ------------------- | ------------------------------------------------------ |
| `npm run check`     | formatage, lint, types et tests unitaires (comme la CI) |
| `npm run test:e2e`  | tests de bout en bout (Playwright, Chromium)           |
| `npm run format`    | formatage (Prettier)                                   |

## Build de production

```bash
npm run build
```

Le résultat est généré dans `dist/`. Les chemins étant relatifs, ce dossier est **portable** : il peut être déposé à n'importe quel emplacement d'un serveur web (racine ou sous-dossier). Chaque [release](https://github.com/norsia-fr/radiolala/releases) en fournit une copie prête à l'emploi (`radiolala-x.y.z-dist.zip`).

## Crédits

- Recherche de radios propulsée par l'API communautaire [Radio-Browser](https://www.radio-browser.info/).
- Polices sous licence libre, licences fournies dans [`public/licences/polices`](public/licences/polices).
- Développé avec ❤️ par **Norsia**.
- Développé avec l'aide de Claude (Anthropic), modèle Claude Opus 5.5.

## Licence

Distribué sous licence **GNU General Public License v3.0**. Voir le fichier [LICENSE](LICENSE) pour les détails.
