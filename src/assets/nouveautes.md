# Radiolala

Version actuelle : **3.0.0**

---  

### Version 3.0.0 — décembre 2026

- **Radiolala entièrement réécrite** : plus rapide, plus légère et plus sûre, avec une interface repensée. Les playlists et réglages de la version 2 ne sont pas repris : la liste initiale est proposée au premier lancement.
- **Options pas à pas** : chaque panneau ne montre que ce qui sert, un choix après l'autre, et de légères animations montrent ce qui apparaît ou disparaît.
- **Player épuré** : le volume et l'arrêt programmé s'ouvrent sous le player, le décompte s'affiche en haut, et pendant le fondu de fin un clic sur « Arrêt… » coupe tout de suite. Un clic sur le nom de la radio en cours la montre dans la liste.
- **Ajouter** : recherche dans l'annuaire Radio-Browser (filtres pays, langue, genre, écoute avant l'ajout) ou saisie à la main, dans la playlist de votre choix sans quitter celle que vous écoutez.
- **Playlists** : création, renommage et duplication sur place ; « Réorganiser la liste » par glisser-déposer (appui long au doigt). Le tri automatique est retiré.
- **Fiches des radios et des dossiers** : tout s'y règle directement, et « Tout annuler » remet comme à l'ouverture. Un dossier peut colorer ses radios (palette, sa propre couleur ou une couleur choisie) et avoir son propre fond.
- **Apparence en trois parties** : les **couleurs** (palettes complètes, générateur, retouches avec alerte quand un texte devient peu lisible), le **style** (polices, tailles, arrondis, dégradés, réglés au curseur) et l'**affichage** (bouton « i » à gauche, à droite ou masqué, boutons en bas, pleine largeur, liste masquée).
- **Historique d'écoute**, avec le temps passé sur chaque radio.
- **Annuler / Rétablir** : les flèches en haut du panneau Options défont et refont tout ce que vous y changez.
- **Données** : export et import dans un nouveau format, vérifié strictement, et partage direct depuis un téléphone. Le **nettoyage** retire les doublons, oublie les volumes mémorisés ou l'historique des modifications, remet les réglages par défaut ou efface tout, sans toucher aux autres applications.

### Version 2.0.2 — décembre 2026

- **Polices** : Conthrax et Budmo sont retirées, car leur licence n'autorise pas leur diffusion dans une application web. Elles sont remplacées par des polices libres proches : **Orbitron** (titre du thème « Néon nuit ») et **Bungee Inline**. Vos réglages et vos thèmes personnels qui les utilisaient basculent automatiquement sur les remplaçantes.
- **Licences** : les licences de toutes les polices sont désormais fournies avec l'application (dossier `licences/polices`).

### Version 2.0.1 — décembre 2026

- **Correctif de sécurité** : les noms de playlists, palettes et thèmes venant d'un fichier importé sont désormais toujours affichés comme du simple texte, et les liens d'une radio (site, flux) n'acceptent plus que les adresses web classiques. Un fichier de partage piégé ne peut plus exécuter de code dans l'application.
- **Nettoyage plus sûr** : « Tout supprimer » et « Réinitialiser le cache » n'effacent plus que les données de Radiolala, sans toucher aux autres applications hébergées à la même adresse.
- **Protection renforcée** : une politique de sécurité du contenu (CSP) s'applique maintenant aussi à la démo en ligne.

### Version 2.0.0 — juin 2026

- **Radiolala devient open source !** Le code est désormais public (licence GPL-3.0) et l'application est accessible en ligne. Merci de l'essayer, de le partager et de proposer vos idées.

### Version 1.9.12 — juin 2026

- **Liste invisible** : une nouvelle option (Apparence → Liste des radios) masque toute la liste pour ne garder que le player — pratique en mode écoute.
- **Le masquage radio par radio est retiré** (l'onglet « œil » disparaît) : les radios qui étaient masquées redeviennent visibles. La nouvelle option « Liste invisible » le remplace plus simplement.
- **Aide après mise à jour** : la fenêtre des nouveautés rappelle qu'en cas de comportement étrange, l'onglet Nettoyage permet de réinitialiser le cache sans perdre vos playlists.

### Version 1.9.11 — juin 2026

- **Panneau Palettes simplifié** : chaque palette n'affiche plus que deux boutons — appliquer, et un engrenage (palettes personnelles) qui déplie les actions avec libellés (couleurs, renommer, supprimer). La palette dépliée est mise en évidence, et l'éditeur de couleurs affiche le nom de chaque couleur (lisible sur mobile).
- **Générateur de palettes revu** : les barres de couleurs (liste + player) sont cliquables pour retoucher une couleur, et tout s'applique **en direct** pendant les réglages. « Palette aléatoire » tire une couleur principale et une harmonie au hasard — les couleurs du player sont désormais accordées au mode choisi (un monochrome reste monochrome partout), sans scintillement, et noir/blanc/gris donnent de vrais niveaux de gris.
- **Ajouts de radios simplifiés** : une nouvelle radio ou un nouveau dossier reprend les couleurs du dernier élément en bas de la liste. (La fonction « utiliser une palette pour les ajouts » est retirée.)
- **Apparence réorganisée** : les réglages des boutons Play/Stop sont rangés dans la section « Bloc titre », à la suite de la police.

### Version 1.9.10 — juin 2026

- **Palettes et thèmes clarifiés** : une palette regroupe désormais **toutes les couleurs** (fond de page, player, boutons, liste des radios) ; un thème regroupe tout le reste (polices, tailles, disposition). Appliquer une palette recolore tout, appliquer un thème ne touche plus aux couleurs.
- **Nouvelle section « Couleurs »** dans Apparence : tous les choix de couleurs au même endroit, avec le panneau Palettes (aperçus doubles player + liste, édition complète, « Palette aléatoire »).
- **Noms toujours lisibles** : la couleur des noms de radios et dossiers est désormais automatique — adaptée au fond (teinte accordée) ou noir & blanc, au choix. Plus jamais de nom illisible après un changement de palette. Une couleur personnalisée peut toujours être choisie radio par radio (fenêtre d'infos), et un bouton permet de tout repasser en automatique.
- **Annonce des nouveautés** : au premier lancement d'une nouvelle version, une fenêtre présente brièvement les changements.

### Version 1.9.9 — juin 2026

- **Gras indépendant — noms et dossiers** : dans Apparence, deux boutons distincts pour mettre en gras les noms de radios et/ou les noms de dossiers.
- **Palettes — mode d'application** : appliquez une palette dans l'ordre, dans l'ordre inverse, ou au hasard. Deux éléments voisins n'ont plus jamais la même couleur.
- **Palettes — édition des couleurs** : modifiez les couleurs de vos palettes personnelles, une par une.
- **Générateur de palettes** : créez une palette à partir d'une couleur de base et d'une harmonie (monochrome, analogues, complémentaire, triadique).
- **Thème aléatoire** : un bouton qui régénère une apparence complète au hasard — à sauvegarder si elle vous plaît.
- **Partage revu** : exportez plusieurs palettes (et les couleurs actuelles de la liste), et choisissez en détail ce que vous importez. Les fichiers non reconnus sont signalés.

### Version 1.9.8 — juin 2026

- **Indicateur de lecture animé** : une petite icône de haut-parleur apparaît sur la radio sélectionnée, et ses ondes s'animent pendant la lecture. Elle remplace les anciens liserés rouges.
- **Palettes rangées** : la section « Palettes » se trouve désormais au bas du panneau « Liste des radios », dans Apparence.
- **Prévisualisation plus robuste** : enchaîner rapidement l'écoute de plusieurs radios des résultats de recherche ne déclenche plus de fausse fenêtre d'erreur.
- **Application allégée** : les polices ont été optimisées (≈ 3× plus légères), pour un chargement plus rapide. La police « Beyond » a été retirée.

### Version 1.9.7 — juin 2026

- **Couleurs des noms de radios** : vous pouvez choisir la couleur du nom de chaque radio ou dossier (dans sa fenêtre d'infos), ou appliquer une couleur à tous les noms d'un coup depuis le panneau Apparence.
- **Couleurs des radios par dossier** : chaque dossier peut décider comment colorer les radios qu'il contient — automatique (contraste), couleurs personnalisées (fond + nom), ou couleurs propres à chaque radio — avec un rendu en pavé plein ou en contour, et un fond de liste automatique ou choisi.
- **Interlettrage des noms** : un nouveau réglage dans Apparence permet d'espacer plus ou moins les lettres des noms de radios.
- **Fenêtre d'infos revue** : présentation plus claire et moderne, en lecture comme en édition. La fiche d'un dossier indique désormais son nombre de radios et la playlist où il se trouve.
- **Boutons play/stop en bas** : quand l'option « Placer les boutons en bas » est active, ils restent collés au bas de l'écran même si la liste est courte.
- **Correction** : fermer une fenêtre d'infos en cliquant à côté annule désormais l'édition en cours (la bonne fiche s'ouvre à chaque fois).

### Version 1.9.6 — mai 2026

- **Boutons du haut du player plus faciles à toucher** : les commandes en haut du bloc de lecture (options, volume, historique) ont désormais une zone tactile plus large, plus fiable au doigt sur mobile.

### Version 1.9.5 — mai 2026

- **Ouverture du dossier de la radio en cours** : cliquer sur le nom de la radio en lecture (dans le bloc titre) ouvre désormais son dossier s'il était fermé, et fait défiler la liste jusqu'à la radio.
- **Glissement des sidebars corrigé sur mobile** : lorsqu'une sidebar (options ou historique) est ouverte, un glissement ne ferme plus l'une pour ouvrir l'autre en même temps. Il faut d'abord la fermer, puis glisser à nouveau pour ouvrir l'autre.

### Version 1.9.4 — mai 2026

- **Bloc « Installation » revu** : le bouton en bas du panneau Options ouvre désormais un petit volet expliquant ce qu'est une PWA et son intérêt. Le diagnostic technique y est rangé comme option secondaire, et le libellé s'adapte si l'application est déjà installée.

### Version 1.9.1 — mai 2026

- Préparation de la mise en ligne du code source. Mise à jour des liens de contact (sidebar Version).

### Version 1.9 — mai 2026

- Réorganisation interne du panneau Options en composants plus petits et plus maintenables. Aucun changement visible, mais des fondations bien plus saines pour la suite.

### Version 1.8.2 — mai 2026

- **Déplacement des radios dans un dossier corrigé** : on peut maintenant réordonner les radios à l'intérieur d'un dossier sans déplacer le dossier entier. (Pour sortir une radio d'un dossier, on continue d'utiliser la fenêtre d'édition de la radio.)

### Version 1.8.1 — mai 2026

- Correction d'une erreur technique au chargement : le pré-cochage de la playlist courante dans l'onglet Partage (export) fonctionne à nouveau.

### Version 1.8.0 — mai 2026

- Harmonisation et modernisation interne du code (réglages d'apparence, recherche de radios, notifications). Aucun changement visible, fondations plus saines.

### Version 1.7.6 — mai 2026

- Nettoyage interne du code et allègement de l'application. Aucun changement visible, mais des fondations plus saines pour la suite.

### Version 1.7.5 — mai 2026

- **Volume par radio** : si une radio est trop forte (ou trop faible) par rapport aux autres, ouvrez le réglage de volume et cliquez sur la petite icône cadenas à droite du pourcentage. Le volume actuel est alors mémorisé pour cette radio : à chaque fois que vous la relancerez, le volume passera automatiquement à la valeur enregistrée. Cliquez à nouveau sur le cadenas pour oublier ce réglage.
- Les radios qui n'ont pas de volume mémorisé gardent le dernier volume utilisé.
- Quand une radio ne figure plus dans aucune playlist ni dans l'historique, son volume mémorisé est automatiquement nettoyé.

### Version 1.7.4 — mai 2026

- **Notifications revues** : nouvelles bulles en bas d'écran avec couleur et icône selon le type de message (info, succès, attention, erreur), croix de fermeture bien placée, et empilement (jusqu'à 3 à la fois).
- **Vous pouvez désormais "épingler" une notification** en cliquant dessus : elle ne disparaît plus toute seule, le temps de la lire ou de copier son contenu. Pour la fermer, cliquez sur la croix ou ailleurs sur la page.

### Version 1.7.3 — mai 2026

- **Plus de bouton pause sur les radios en direct** : le pause n'avait pas vraiment de sens (impossible de reprendre dans le passé sur un flux en direct, et le navigateur continuait à consommer du réseau et de la batterie en silence). Maintenant un seul bouton stop, qui coupe en douceur (fondu de 0.5 s). Pendant ce court fondu, si vous changez d'avis, recliquez sur play et la lecture reprend sans coupure ni rebuffer — utile contre les clics accidentels.
- Le bouton pause **reviendra** quand vous lirez des fichiers audio (podcasts, MP3) où il a un vrai sens (reprendre exactement là où on s'est arrêté).

### Version 1.7.2 — mai 2026

- **Barre des onglets du panneau Options revue** : couleurs identifiantes plus visibles, fond uniforme, et adaptation automatique au mode clair/sombre.

### Version 1.7.1 — mai 2026

- **Fenêtres de confirmation et de saisie revues** : plus aucune popup grise du navigateur. Tous les renommages (playlist, thème, palette), suppressions et messages d'information passent désormais par de jolies fenêtres intégrées à l'application, cohérentes avec le reste de l'interface en mode clair comme en mode sombre.
- **Noms de dossiers à nouveau lisibles** quelle que soit la couleur du dossier (clair ou sombre).
- **Quelques interrupteurs d'apparence** qui restaient affichés "désactivé" alors que l'option était bien active : corrigés (Coins arrondis du bloc titre, Dégradé en fond, Titre en gras).
- Sous le capot : nettoyage de code, suppression de vieilleries, et meilleure cohérence des réglages par défaut.

### Version 1.7 — mai 2026

- **Partage** : un nouvel onglet "Partage" dans le panneau Options vous permet d'exporter et d'importer vos playlists, vos thèmes et vos palettes dans un seul fichier `.json`. Vous pouvez choisir exactement ce que vous voulez inclure (plusieurs playlists à la fois si vous voulez), puis envoyer le fichier à qui vous voulez. À l'import, vous voyez le contenu du fichier reçu et vous cochez ce que vous souhaitez ajouter à votre Radiolala.
- L'ancien bouton de téléchargement par playlist a été retiré : tout passe par "Partage" désormais, plus simple et plus complet.

### Version 1.6 — mai 2026

- **Thèmes** : 4 thèmes prédéfinis (Néon nuit, Lumière du jour, Forêt, Marine) dans le panneau Apparence. Un clic suffit pour changer l'apparence générale (couleurs du player, polices, layout). Vous pouvez aussi sauvegarder votre apparence actuelle sous un nom et constituer votre propre collection.
- **Palettes de couleurs pour les radios** : 6 palettes prédéfinies (Coucher de soleil, Océan, Forêt, Pastel, Vibrant, Monochrome). Pour chaque palette, deux usages possibles :
  - **Appliquer à la playlist courante** : repeint toutes les radios et dossiers en cyclant dans la palette
  - **Activer pour les ajouts** : chaque nouvelle radio ou dossier prend automatiquement la couleur suivante de la palette
- Vous pouvez aussi **extraire une palette à partir de votre playlist** (récupère les couleurs déjà choisies sur vos radios).
- **Mode clair/sombre revu** : l'interrupteur lune/soleil n'agit plus que sur les sidebars et fenêtres. Le player et la liste des radios gardent leurs couleurs personnalisées (ou celles du thème) quel que soit le mode choisi. Plus d'incohérence visuelle.

### Version 1.5 — mai 2026

- **Historique des radios écoutées** : accessible depuis la nouvelle icône horloge en haut à droite du player, ou par un glissement depuis le bord droit de l'écran. Chaque radio écoutée s'y retrouve, avec la date relative. Trois actions sur chaque entrée : relancer la lecture, ajouter à la playlist courante (si pas déjà présente), supprimer de l'historique. L'historique peut être désactivé via un interrupteur, ou vidé d'un coup. Les 100 dernières radios sont conservées.

### Version 1.4 — mai 2026

- **Sleep timer** : programmez l'arrêt automatique de la lecture après un délai choisi. Une icône sablier apparaît à droite de la minuterie dans le player ; un clic ouvre les réglages avec deux curseurs (durée et fondu sonore final), l'heure de fin s'affiche en temps réel et un décompte apparaît une fois lancé. Plusieurs durées préréglées (5, 15, 30, 60, 120 min par défaut), entièrement personnalisables.

### Version 1.3 — mai 2026

- Le nom de la radio en cours reste affiché dans le player même si vous videz la liste, changez de playlist ou supprimez la radio
- Améliorations internes du stockage (plus rapide, plus fiable)

### Version 1.2 — mai 2026

- Bouton "Installer Radiolala" toujours accessible en bas du panneau Options
- Outils de diagnostic et de remise à zéro du cache dans le panneau Nettoyage, utiles en cas de problème d'affichage ou d'installation
- Lecture des flux radio à nouveau fluide (correction d'un blocage qui pouvait apparaître sur certains hébergements)
- Stabilité et améliorations internes

### Version 1.1 — mai 2026

- Cliquer sur le titre dans le player vous amène à la radio en cours dans la liste
- Choix du dossier et de la playlist depuis la fenêtre d'édition d'une radio
- Meilleure gestion des erreurs de flux (avec un bouton pour ouvrir le flux dans un nouvel onglet)
- Choix libre des couleurs grâce à un sélecteur de couleur
- Fondu sonore à l'arrêt de la lecture

### Version 1.0.1 — mai 2025

- Installation possible sur smartphone, tablette ou ordinateur (PWA)
- Gestion complète des playlists : créer, renommer, dupliquer, fusionner, importer, exporter
- Création de dossiers pour grouper les radios
- Réorganisation par glisser-déposer
- Masquage individuel ou global des radios
- Tri par nom, pays, genre ou visibilité
- Recherche de radios via Radio-Browser.info
- Personnalisation des couleurs, polices, tailles et disposition
- Mode sombre / clair
- Ouverture des options par glissement (swipe) sur mobile

### Version 1.0 — 7 mars 2025

Première sortie publique.
