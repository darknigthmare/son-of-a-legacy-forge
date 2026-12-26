# Rapport de validation — Legacy Forge 1.3.0

26 décembre 2026 · [Inventaire](docs/PROGRESSION.md) · [Critères de la bible](docs/BIBLE_JEU.md#validation)

## Risques traités depuis la 1.2.0

| Priorité | Risque | Contrôle effectué |
|---|---|---|
| P0 | Perdre la vague d’une lignée pendant le défi des Archives ou recharger une décision en double | Comparaison du point de reprise avant et après le miroir, nouvelle ouverture de la campagne et rechargement après un choix. Le défi conserve son record, sans créer de point de reprise concurrent. |
| P0 | Accepter un souvenir inventé, le cumuler ou le transmettre après abandon | Validation des identifiants, des parents et des déclencheurs. Vérification du tir de Null, du seuil de vie de la Gueule avant soin et de la fusion à la Couronne. |
| P0 | Supprimer les mauvais tirs quand Dernier souffle se déclenche au milieu d’une salve | Dissipation marquée pendant la collision, puis filtrage des projectiles. Vérification des tirs proches et lointains. |
| P1 | Perdre les données de la 1.2.0 ou altérer le profil avec un ancien client | Lecture d’une partie 1.2 issue du moteur de `db80ba5`, migration au schéma 3 et contrôle du refus d’écriture par le client précédent. |
| P1 | Inverser les parents et perdre une signature, saturer les effets en arène | 22 signatures dans les deux ordres. Pour les 19 nouvelles, simulation avec un boss, 25 ennemis et 100 projectiles sur 180 pas à 30 Hz. Cette simulation ne mesure pas le débit graphique. |
| P1 | Scènes inaccessibles sur un écran court | Interaction avec les cartes, le choix du souvenir, la pause et les chapitres dans Chrome. Inspection des écrans de forge, du journal et du miroir. |

## Moteur et compatibilité

- `npm run qa` contrôle la syntaxe, les tests, les comptes de la bible, le cache et la génération des deux éditions. Les 21 scripts sont valides et les 93 tests des cinq fichiers sont passés. La distribution compte 33 fichiers vérifiés. Les deux copies du HTML autonome ont la même empreinte SHA-256. Le parcours des codes couvre 6 912 combinaisons ordonnées de parents et d’éducation avec une graine de test par cas.
- Le test de migration complémentaire utilise l’ancien moteur en contexte Node isolé. Une défaite par le moteur et une victoire déclenchée par `end(true)` ont produit un profil de 17 129 octets. La lecture en 1.3 a conservé deux héros, 120 Essence, un rang acheté et la première vague de G2. Ce contrôle porte sur les données, indépendamment de la difficulté des combats.
- Les 13 planches WebP contiennent 120 dessins inventoriés, dont 56 nouveaux. Le build vérifie la présence des ressources et la synchronisation du fichier autonome. Le compte des dessins repose sur l’inspection des planches.

## Parcours Chrome 159.0.8154.113

Tests locaux avec Playwright Core, Chrome sans interface graphique et profils éphémères. Le dossier `dist` a été servi sur la boucle locale par Node après des délais d’attente intermittents lors des premiers essais avec le serveur Python. Les commandes suivantes supposent ce dossier déjà servi sur le port indiqué et Playwright Core disponible pour Node.

```sh
node scripts/lineage-qa.cjs http://127.0.0.1:48763/
node scripts/browser-qa.cjs http://127.0.0.1:48763/
node scripts/browser-qa.cjs PLAY_SON_OF_A_LEGACY_FORGE.html
node scripts/mobile-qa.cjs http://127.0.0.1:48763/
```

| Parcours | Résultat et conditions |
|---|---|
| Campagne web et autonome | Pyra × Nyx, douze vagues, trois boss, choix des chapitres I et III, 188 éliminations, 477 Essence, achat laissant 407 Essence et forge en G2. Reprise autour de la première adaptation. Aucune erreur rapportée. Héros de test renforcé à 100 000 PV et 5 000 dégâts, simulation accélérée. |
| Mémoire génétique | Une Légende de test sert de parent à un descendant. Le passage de niveau est déclenché pour vérifier la sélection de Main tendue, le retour au menu et la persistance de la mission. |
| Archives inversées | Pyra × Volt-9, trois épreuves franchies avec une Légende préparée, sans augmenter ses PV ni ses dégâts. Commandes automatisées et simulation par pas. Défense du Clone, transmission de la fusion, victoire, rechargement du record et abandon contrôlé. La campagne suspendue reste disponible. |
| Chroniques tactiles | Mise en situation des chapitres I et II avec un descendant de test. Sélection en portrait 390 × 664 et paysage 844 × 390, puis contrôle des décisions après rechargement. |
| Commandes mobiles | Sept commandes accessibles dans chaque orientation. Pouvoir, fusion, pause, retour, rechargement, reprise, abandon et inscription de la paire au Codex. |

## Limites de cette recette

Les contrôles tactiles utilisent l’émulation de Chrome. Safari, les téléphones physiques, les longues sessions sur matériel modeste et le ressenti de joueurs débutants restent à évaluer. Les victoires automatisées ne permettent pas de conclure sur l’équilibrage. Le rendu repose sur des poses dessinées, des assemblages animés et des effets Canvas 2D. Le défi des Archives se termine en une session. Un rechargement pendant ce défi rend la main au menu et conserve la sauvegarde de campagne.

---

# Archive du rapport de validation — Legacy Forge 1.2.0

26 décembre 2026 · [Inventaire](docs/PROGRESSION.md) · [Critères de la bible](docs/BIBLE_JEU.md#validation)

## Audit depuis le moteur 1.1.0

Référence de travail `58ea280`, moteur publié précédemment sous `db69cc5`. Les niveaux ci-dessous indiquent la priorité des problèmes rencontrés.

| Priorité | Constat et conséquence | Intervention 1.2.0 | Contrôle |
|---|---|---|---|
| P0 | Après expiration du combo ou du délai de bouclier, une valeur négative pouvait rendre le point de vague invalide. | Bornes du moteur alignées sur la validation. Message en cas d’échec et reprise du dernier point confirmé. | Tests de reprise avec et sans bouclier, contrôle des 12 vagues dans Chrome. |
| P0 | Import, fichier illisible, version future, autre fenêtre et quota pouvaient mettre le profil en danger. L’ajout au plafond retirait le doyen. | Conservation des données brutes récupérables, détection d’une copie périmée, transactions et nouvelle tentative d’archivage. Réserve des 300 places sans éviction automatique. | Tests de refus, restauration, achat, retrait, revanche et remplissage de l’arbre. |
| P1 | Des choix de forge pouvaient disparaître, l’essai libre empiétait sur la campagne et le code d’un gagnant pouvait perdre son prestige. | Brouillon au fil des choix, confirmation de remplacement, laboratoire isolé, code actualisé après archivage. | Rechargements et G2 après victoire comme après défaite. |
| P1 | Tir de Sangsue soignant même après esquive, résistance sans effet, descriptions génériques ou plus ambitieuses que les capacités. | Drain calculé sur la vie perdue, Exil actif, effets affichés dans la fiche, trois fusions spécialisées. | Tests des défenses et des deux ordres de chaque signature. |
| P1 | Commandes tactiles, recouvrement du boss, animations, retour au clavier et alertes de sauvegarde. | Arène proportionnelle, vitesses de recharge visibles, focus des fenêtres, repères de frappe et barre de boss compacte. | Chrome clavier et pointeur tactile émulé, vérification des cartes et de la pause. |
| P2 | Difficulté à distinguer les branches, les objectifs et les trois royaumes. | Codex, conseils de boss, illustrations d’issue, portraits et textures. | Contrôle des compteurs, inspection des captures et de la taille des fichiers. |
| P2 | Redessin pendant la pause, effets sonores et visuels intrusifs. | Rendu à la demande en pause, atténuation Web Audio, mouvement réduit et réglages persistants. | Un appel de dessin sur 500 ms de pause observée. Activation de la pause audio et conservation des réglages. |
| P2 | Risque de divergence entre les images du jeu web, le cache et le fichier autonome. | Validation des chemins, intégration WebP, synchronisation explicite, manifeste des empreintes et contrôle des chiffres documentés. | Build, comparaison du HTML suivi et du HTML généré, campagne locale hors ligne. |

## Recette de la bible

Exécution avec Chrome 159.0.8154.113 sans interface graphique, profils temporaires séparés. Les deux victoires utilisent un héros renforcé à 100 000 PV et 5 000 dégâts et plusieurs pas de simulation de 1/60 s par image. Les vagues, les collisions, les cartes, l’archivage et les achats passent par le moteur. Cette méthode permet de tester les transitions. La difficulté pour un joueur reste à mesurer.

| Parcours du §10 | Preuve obtenue | Limite |
|---|---|---|
| Premiers pas | Rechargement après Pyra puis le mentor, choix de deux autres cartes et révélation. | La compréhension du tir dominant demande un essai utilisateur. |
| Reproductibilité | 6 912 passages dans le générateur et décodeur, six mutations observées. Les exemples sur deux générations de la bible ont été reproduits avec le statut de Légende simulé pour le premier parent. | Une graine par combinaison dans le test exhaustif des paires et éducations. |
| Ancien code | En VM Node, 6 912 codes générés avec les sources 1.1.0 du commit de référence et un code G2 relus en 1.2.0. Rejet d’un code amputé de douze caractères et d’une puissance de 14. | Contrôle de migration ponctuel, distinct de la suite automatique. |
| Mission | Reprise après pause et rechargement hors connexion, identité et vague conservées. Tests des délais expirés, du bouclier et du point de vague. | La reprise rejoue le segment en cours depuis sa frontière. |
| Changement de royaume | Rechargement avant la carte après Null, retour à la vague 4 et réapparition de l’adaptation. Après le choix, reprise dans les Déchets avec même héros, même niveau, mêmes dégâts et même journal de boss. | Les mouvements et le tirage des adversaires peuvent varier. |
| Défaite et transmission | Sans tirer, une défaite réelle en G1 donne 32 Essence. Export et réimport JSON réussis. Autre profil avec deux abandons, 64 Essence, une fiche, deux résultats et un descendant G2. | Le gain de 32 correspond à zéro élimination en Nurserie. |
| Victoire | Pyra × Nyx sur site local et Pyra × Pyra en fichier autonome. Douze vagues, trois boss, une victoire, deux adaptations, achat de Vitalité et forge G2 avec Glacia. | Assistance de combat. Les résultats varient selon les ennemis. |
| Laboratoire | Après une simulation interrompue au bilan, comparaison du brouillon, de la mission suspendue, des archives, des statistiques et du solde. Tous inchangés. | Contrôle sur un profil neuf. |
| Sauvegarde en difficulté | Quota simulé, lecture refusée, second onglet périmé, fichier futur, archivage au plafond et restauration de la dernière écriture confirmée. | Le contrôle de révision ne fournit aucun verrou distribué entre navigateurs. |
| Écrans | Bureau 1440 × 900 et 1440 × 1000. Profil tactile 390 × 664 et 844 × 390. Sept commandes d’au moins 44 px détectées, A et F activés, pause et reprise. Trois cartes visibles et choix tactile dans les deux orientations par ouverture forcée du panneau. | Chrome avec émulation tactile. Safari, appareils physiques et lecteurs d’écran restent à valider. |
| Distribution | HTML autonome et Web en 1.2.0. Chargement local, import, rechargement et reprise d’une sauvegarde 1.1 de schéma 2 avec deux archives, 120 Essence, un rang et une mission G2. | La migration en VM simule une victoire. Le cache nécessite un premier chargement en ligne. |

Sur un premier essai simultané de plusieurs navigateurs, le serveur local a renvoyé un refus de connexion sur une ressource. Le parcours des réglages, du codex, de la fusion et du bilan a réussi en exécution isolée. Aucun test de charge ou de fidélité du mixage sonore n’a été réalisé.

## Reproduire les contrôles

- `npm run sync:standalone` actualise le HTML autonome. `npm run qa` contrôle les 16 scripts, exécute les 27 tests Node, compare l’inventaire et produit les 24 fichiers référencés dans `dist/build-manifest.json`.
- Pour les scénarios optionnels, rendre Chrome et `playwright-core` disponibles à Node, puis servir `dist` sur la boucle locale. Ces outils restent hors du build de production.

```sh
python -m http.server 48761 --bind 127.0.0.1 --directory dist
```

Dans un second terminal depuis la racine du jeu, exécuter les parcours.

```sh
node scripts/browser-qa.cjs http://127.0.0.1:48761/
node scripts/browser-qa.cjs PLAY_SON_OF_A_LEGACY_FORGE.html --double
node scripts/mobile-qa.cjs http://127.0.0.1:48761/
```

Le contrôle tactile peut également viser le domaine de production. Les scénarios complémentaires de perte naturelle, de migration, de laboratoire et de réglages ont été exécutés séparément. La publication doit être vérifiée après le push, par l’état du déploiement, son commit, son alias et les réponses HTTP des fichiers.

---

# Archive du rapport de validation — Legacy Forge 1.0

Validation automatisée réalisée sous Chromium headless en 1440×1000 et 1280×800.

## Parcours vérifiés

- Chargement de l’écran d’accueil et rendu Canvas.
- Affichage des 12 Origines.
- Sélection des deux parents et remplacement des emplacements A/B.
- Sélection des trois décisions d’éducation.
- Génération déterministe de l’héritier.
- Encodage puis décodage du code génétique `SOA1-`.
- Lancement de l’arène et activation des commandes 1, 2 et R.
- Apparition et élimination d’une vague complète.
- Apparition du Gardien Null et exécution de son comportement.
- Simulation intégrale des 12 vagues et des trois boss.
- Écran de victoire et attribution de l’Essence.
- Archivage dans l’arbre généalogique.
- Réutilisation d’un héritier comme parent.
- Création correcte d’un descendant de génération 2.

## Résultat

- Aucune erreur JavaScript non gérée détectée pendant les parcours.
- Les trois boss enregistrés à la fin de la campagne : Gardien Null, Gueule Composite et Progéniteur.
- Sauvegarde, import/export et dynastie fonctionnels lors des tests.
