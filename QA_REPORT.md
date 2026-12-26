# Rapport de validation — Legacy Forge 1.7.0

26 décembre 2026 · [Bible](docs/BIBLE_JEU.md) · [Progression](docs/PROGRESSION.md) · [Rapport 1.6](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/5df2afe/QA_REPORT.md)

## Périmètre et audit

| Priorité | Risque | Résultat observé |
|---|---|---|
| P0 | Perdre un héritier, une reprise ou un sceau en changeant de version | Lecture croisée 1.6 et 1.7, refus d’un ancien onglet, écriture réessayée après saturation simulée. |
| P0 | Rester en mouvement ou en tir après une interruption | Pause au changement d’onglet et remise à zéro des entrées. Le verrouillage d’un téléphone reste à vérifier. |
| P1 | Ne rien tirer lors d’une pression courte entre deux images | Tir déclenché à la pression, appui bref vérifié dans WebKit. |
| P1 | Modifier le profil pendant un entraînement ou en consultant deux branches | Comparaison avant et après les exercices. Les sceaux du quai sont les seules récompenses persistantes de ces défis. |
| P1 | Afficher un ralenti différent du combat annoncé | Recalcul avec la graine du duel et contrôle de la dernière blessure. |
| P2 | Perdre les repères visuels ou sonores en mode mobile | Deux décors, quatre états du navire, repères de forme, sous-titres et diagnostic de 30 secondes. Écoute physique en attente. |

## Contrôles de livraison

- Après `npm run sync:standalone`, la commande `npm run qa` valide 35 scripts, **345 tests dans 21 fichiers** sans échec ni omission, l’inventaire et la construction de la distribution.
- Le serveur local a renvoyé HTTP 200 pour l’accueil, le manifeste et les 72 fichiers référencés. Les 72 empreintes SHA-256 concordent. La version publique se vérifie séparément dans le [manifeste de production](https://son-of-a-legacy-forge.vercel.app/build-manifest.json).
- Les deux copies du HTML autonome, à la racine et dans `dist`, pèsent 35 156 964 octets chacune. SHA-256 commun `d7adb0b950d3ecd2fdda4e91b44d1d4952fcd9124b17421944cef52a9211fcee`.
- Les 33 planches WebP regroupent 317 dessins pour 21 085 038 octets, dont 916 998 pour les deux nouvelles planches. Les quatre morceaux existants sont conservés.

## Parcours en navigateur

Playwright Core a piloté Chrome 159.0.8154.113 et WebKit 27.2 sur ordinateur avec des profils jetables. Les scénarios utilisent la distribution locale et, quand indiqué, le fichier autonome ouvert directement.

| Parcours | Contrôle |
|---|---|
| Fractures | Douze vagues, trois boss, choix d’amélioration, rechargement à la vague 4, victoire et génération 2. Sur le web, 194 éliminations et 486 Essences puis 416 après achat. En autonome, 190 éliminations et 480 puis 410 Essences. |
| Expédition | Douze vagues sur le web, deux duels secrets et transmission de la Concorde en génération 2 après rechargement. Reprise et abandon en vue mobile. |
| [Dernier quai](docs/QUAI.md) | Sur deux archives préparées de génération 2, le pilote a défendu la coque en 26 s avec 3 fleurs et 24 éliminations, puis franchi 3 phares en 19 s avec 18 éliminations. Les deux lettres et les 4 sceaux restent accessibles après rechargement. Les campagnes et l’Essence sont intactes. |
| [Relais](docs/ACADEMIE.md) | Trois victoires consécutives, puis défaite sur l’ordre inverse. Contrôle du report exact des PV, des bottes et de la comparaison. Les tests construisent les 336 ordres possibles. Seuls des parcours représentatifs ont été combattus. |
| [Laboratoire](docs/LABORATOIRE.md) | Graine PRISME, vague 8, Nyra. Dernier impact au pas 405, soit 6,75 s. Les 180 pas précédents sont lisibles au ralenti. Nouvelle lecture LAB2, classement identique, profil intact, CSV de 140 combats plus son en-tête. |
| [Arbre](docs/HERITAGE.md) | Deux épingles, permutation, rechargement, 31 lignes, filtres, navigation au clavier et retour du laboratoire. Annuler préserve la forge précédente. Confirmer importe les deux parents. Chrome web et autonome en vue bureau et tactile. |
| Hors connexion | Après installation du cache `legacy-forge-v1.7.0`, rechargement de Chrome hors ligne, même campagne et même héritier. Défaite sans assistance, un héritier et 32 Essences. Export et import JSON par l’interface, puis rechargement hors ligne. |

Les longues campagnes utilisent des statistiques renforcées pour faire défiler les étapes. Le relais utilise des dégâts contrôlés. Les missions du quai se jouent avec les statistiques normales, un pilote de mouvement et les commandes de combat. Des passages en temps réel ont été complétés par des répétitions accélérées. Ces parcours mesurent le fonctionnement des transitions et des récompenses. L’équilibrage humain reste à évaluer.

## Sauvegardes et accessibilité

Le moteur 1.6 du commit `5df2afe` a créé un profil au schéma 6 avec 120 Essences, la Concorde, les deux duels secrets, un héritier de génération 2, les bottes, la décision du Verger et deux reprises à la vague 1. Ces données ont traversé la mise à jour. Une écriture concurrente de la 1.6 a renvoyé `STALE_SAVE`. Après relecture puis écriture depuis la 1.6, les nouveaux sceaux sont restés présents.

Les essais Chrome ont couvert 1 440 × 940, 390 × 740, 390 × 664, 844 × 390 et 320 × 600 selon les écrans. La comparaison passe au clavier avec Tab, Maj + Tab et Échap. Aucun débordement horizontal sur les panneaux contrôlés. Les scénarios du quai, du relais, du ralenti et du diagnostic ont aussi été exécutés dans WebKit sous Windows, avec le profil de fenêtre iPhone 13.

## Mesures et limites mobiles

- Chrome a reçu deux contacts simultanés, un changement d’orientation et les sept commandes tactiles. Les sept cibles mesurées atteignent 44 pixels CSS. Le changement d’onglet a provoqué une perte de focus et la pause. Le navigateur automatisé n’a pas signalé de masquage pendant cet essai.
- Sur 30 secondes de diagnostic sous charge, 1 592 intervalles entre images ont donné une médiane de 17,8 ms et un 95e centile de 31,1 ms. Les six mesures de commande jusqu’au dessin ont donné 52,9 et 72,2 ms. Cet échantillon ne permet pas de prédire la latence tactile sur téléphone.
- Chrome a demandé une voix française locale. WebKit n’a pas confirmé de voix locale disponible. Les sous-titres restent lisibles. Aucun profil vocal n’a été enregistré.
- **Téléphones physiques vérifiés 0/2.** Aucun Android ni iPhone accessible. L’écoute, le verrouillage, les marges physiques et la tenue sur dix minutes restent à mesurer avec le [protocole mobile](docs/MOBILE.md).

## Reproduire les scénarios

Servir `dist` sur la boucle locale, avec Playwright Core et les navigateurs disponibles dans l’environnement de test. Les deux scripts ci-dessous refusent un domaine distant. Les scénarios historiques restent dans `scripts/browser-qa.cjs`, `scripts/mobile-qa.cjs`, `scripts/expedition-qa.cjs` et `scripts/edition-qa.cjs`.

```sh
node scripts/quay-qa.cjs http://127.0.0.1:48772/ --full-device
node scripts/quay-qa.cjs http://127.0.0.1:48772/ --webkit --mobile
node scripts/comparison-qa.cjs http://127.0.0.1:48772/
node scripts/comparison-qa.cjs PLAY_SON_OF_A_LEGACY_FORGE.html
```
