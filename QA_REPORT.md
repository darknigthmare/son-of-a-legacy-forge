# Rapport de validation — Legacy Forge 1.8.0

27 décembre 2026 · [Bible](docs/BIBLE_JEU.md) · [Inventaire](docs/PROGRESSION.md) · [Rapport 1.7](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/ce87809/QA_REPORT.md)

## Contrôles de livraison

- `npm run sync:standalone` puis `npm run qa` ont validé 40 scripts et 378 tests dans 25 fichiers, sans échec ni omission. Le contrôle automatique recoupe les mesures de contenu avec le bilan.
- Le serveur local a renvoyé HTTP 200 pour l’accueil, le manifeste et les 76 fichiers référencés. Les empreintes SHA-256 concordent pour les 76 fichiers. Le [manifeste de production](https://son-of-a-legacy-forge.vercel.app/build-manifest.json) indique la version effectivement publiée, indépendamment de ce rapport local.
- Le fichier autonome et sa copie dans la distribution pèsent chacun 37 079 615 octets. SHA-256 commun `f88057e46d89afa9d0edbaafe60c08322088c8f92eeacf7af3d718caf186c46b`.
- Les 36 planches WebP contiennent 327 dessins pour 22 476 418 octets, dont 1 391 380 octets pour les trois nouvelles planches. Les quatre morceaux existants sont conservés. Les six répliques de départ utilisent les voix françaises locales et les sous-titres. Aucun profil vocal créé.

## Sauvegarde et reprise

| Risque | Vérification |
|---|---|
| Réécriture du palmarès par l’ancien moteur | Passage au schéma 7. Le moteur du commit `ce87809` a créé une vraie sauvegarde 1.7 au schéma 6, avec 123 Essences, les quatre sceaux du quai, un descendant de génération 2 et les deux campagnes à la vague 1. La 1.8 a conservé ces données. L’ancien onglet renvoie `STALE_SAVE`. Après relecture, le moteur 1.7 refuse d’écrire le schéma 7. Le JSON de la 1.8 se réimporte avec les sceaux supplémentaires. |
| Perte de progression hors ligne | Chrome tactile, profil neuf. Cache `legacy-forge-v1.8.0` de 75 entrées. Après coupure du réseau et rechargement, la même mission et le même héritier reprennent. Après abandon et second rechargement, un héritier, 32 Essences, le code des voyages et la nouvelle illustration restent accessibles. |
| Perte d’une récompense | Stockage saturé simulé, refus sans mutation, réessai, ancienne fenêtre et dédoublonnage des gains. Tests d’import de palmarès incomplet, en double et trop volumineux. |
| Héritier retiré | Les lettres restent lisibles. Un écho permet de rejoindre les deux Vergers avec les quatre sceaux. La branche retirée reste absente. |

## Parcours en navigateur

Playwright Core a piloté Chrome 159.0.8154.113 et WebKit 27.2 sur ordinateur. Les tests emploient des profils jetables. Les parcours utilisent la distribution locale, le serveur de sources ou le fichier HTML ouvert directement selon le scénario.

- **Fractures.** Chrome web a terminé les douze vagues, les trois boss et les choix d’amélioration. Reprise à la vague 4, victoire, 188 éliminations, 477 Essences puis 407 après achat et génération 2.
- **Royaumes perdus.** Douze vagues, les deux adversaires secrets et la Concorde transmise à la génération 2 après rechargement. Reprise et abandon en vue tactile.
- **Forge tactile.** Rechargement après le premier parent, puis après le mentor. Les sept cibles contrôlées restent accessibles en 390 × 664 et 844 × 390. Pouvoir, fusion, reprise, abandon et compteur du Codex vérifiés.
- **Laboratoire.** Nyra, graine PRISME, vague 4, projectile de Null à 2,05 s. En esquivant, 162 PV contre 152,4 PV en restant immobile. Reprise de la vague 8, rotation, pause, stick et esquive simultanés, retour au classement et profil inchangé sur Chrome. Des contrôles supplémentaires ont reconstruit 78 points de départ dans 26 combats avec blessure sur les vagues 4, 8 et 12.
- **Académie.** Chrome bureau et Pixel 7 émulé, puis 844 × 390 et 320 × 600. Deux victoires et deux défaites contrôlées. Record de 57,03 s sur le trio de test. Vérification des meilleurs duels indépendants, de la séparation des parcours, du refus puis du réessai après saturation, du rechargement et de la relance depuis le palmarès.

Les longues campagnes utilisent des statistiques renforcées pour parcourir les transitions. Les temps et dégâts des relais sont contrôlés par le scénario. Les tests de campagne ne mesurent pas la difficulté pour un joueur.

## Six missions des familles

Les choix des six héritiers de génération 2 ont été préparés dans une sauvegarde locale. La réunion est inaccessible sans les quatre sceaux du quai. Les missions ont été gagnées à statistiques normales avec un pilote de mouvement, de tir et de pouvoirs. Le test Chrome web a utilisé la cadence du moteur. Le fichier autonome final a ensuite été rejoué en accéléré avec le tir du second enfant. Le Codex et les douze sceaux ont été contrôlés après rechargement.

| Mission | Objectif atteint | Temps de jeu dans le fichier autonome |
|---|---|---:|
| [Les lettres sous le pont](PREVIEWS/clef-1.8.jpg) | 3 lettres | 16,54 s |
| [Le fil des fugitifs](PREVIEWS/peage-1.8.jpg) | 5 portes et aucun heurt | 5,56 s |
| [La mer sans étoiles](PREVIEWS/lanterne-1.8.jpg) | 4 feux | 10,05 s |
| [Les cabines de passage](PREVIEWS/barques-1.8.jpg) | 3 barques | 8,58 s |
| [Le Verger des cascades](PREVIEWS/cascades-1.8.jpg) | 4 jardins | 12,29 s |
| [Le Verger de la lune](PREVIEWS/comete-1.8.jpg) | 6 astres | 10,44 s |

## Essais mobiles et limites

- **Diagnostic.** Chrome sous profil Pixel 7 a terminé le test de 30 secondes et l’endurance de 600 secondes accélérée. WebKit sous profil iPhone 13 a terminé 30 secondes accélérées sur la même sauvegarde importée. Les sept cibles tactiles, la rotation et les pressions ont été vérifiées dans les deux moteurs. Deux contacts simultanés ont été injectés sous Chrome. Le diagnostic préserve la sauvegarde. Les vingt séquences et leurs 480 entrées sont également couvertes par les tests du moteur.
- **Esquive.** WebKit a validé le projectile de Null, le portrait et le paysage. En duel à vitesse normale sur la vague 8, arrêt à 2,27 s de l’impact, reprise et fin à 6,75 s puis retour au bilan. La série WebKit à demi-vitesse a dépassé le délai de 60 s après la pause. Le diagnostic de 30 s à vitesse normale a dépassé le délai de 300 s dans ce moteur sous charge. Les tests accélérés servent à contrôler les transitions, sans conclure sur la fluidité.
- **Comparaison REP1.** Depuis le bilan puis depuis deux codes, les mêmes données de jeu ont été reconnues sur les deux profils. Le scénario vérifie aussi le rejet d’un code incorrect, l’accès refusé au presse-papiers, les contrôles manuels laissés sur « Non vérifié » et l’absence de débordement à 320 pixels. La [capture de comparaison](PREVIEWS/mobile-1.8.jpg) provient d’une simulation accélérée sous forte charge. Les temps ne sont pas représentatifs.
- **Voyages.** Le premier parcours WebKit en émulation tactile a dépassé le délai de chargement, puis la première mission a dépassé le délai de rendu. Le scénario de contrôle rapide groupe 45 pas à 1/60 s par image. Les tests à cadence normale restent disponibles avec `--real`.

**Téléphones physiques vérifiés 0/2.** Aucun Android ni iPhone exploitable dans les périphériques Windows, aucun outil ADB ou iOS accessible. L’écoute, le verrouillage, les marges réelles de l’écran, la consommation et la tenue sur dix minutes restent à contrôler sur les deux appareils. Les mesures d’une séance accélérée ne décrivent pas la latence matérielle.

## Reproduire les nouveaux essais

Servir `dist` sur la boucle locale avec Playwright Core et les navigateurs de test disponibles. Utiliser `WEBKIT_PATH` si nécessaire et `LEGACY_FORGE_FOLDER` pour enregistrer les captures. Les quatre scénarios refusent les domaines distants.

```sh
node scripts/voyages-qa.cjs http://127.0.0.1:48810/ --desktop --real
node scripts/voyages-qa.cjs PLAY_SON_OF_A_LEGACY_FORGE.html --desktop
node scripts/voyages-qa.cjs http://127.0.0.1:48810/ --mobile --webkit
node scripts/records-qa.cjs http://127.0.0.1:48810/
node scripts/dodge-qa.cjs http://127.0.0.1:48810/
node scripts/device-qa.cjs http://127.0.0.1:48810/ --fast
```

[Guide des voyages](docs/VOYAGES.md) · [Exercice d’esquive](docs/LABORATOIRE.md) · [Palmarès](docs/ACADEMIE.md) · [Protocole mobile](docs/MOBILE.md)
