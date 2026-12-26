# Rapport de validation — Legacy Forge 1.5.0

26 décembre 2026 · [Inventaire](docs/PROGRESSION.md) · [Bible](docs/BIBLE_JEU.md) · [Métamorphoses](docs/METAMORPHOSES.md) · [Laboratoire](docs/LABORATOIRE.md)

## Contrôles de livraison

- Le contrôle Node recense 28 scripts et 263 tests dans douze fichiers. Le calcul du bilan continue à couvrir 6 912 combinaisons ordonnées de forge.
- L’édition contient 26 planches WebP, 271 dessins et quatre morceaux originaux. Les trois nouvelles planches ajoutent 2 861 626 octets. L’édition autonome tient dans un HTML de 28,28 Mo environ.
- Sur le serveur HTTP local de validation de `dist`, les 57 fichiers du manifeste ont répondu 200. Leurs empreintes SHA-256 et celle de l’accueil correspondent au build. Le statut de la production doit être vérifié séparément à chaque publication.

## Régressions et cas limites

| Priorité | Risque | Contrôle |
|---|---|---|
| P0 | Réattribuer à la mauvaise branche une fin obtenue avant les témoignages. | Migration au schéma 5 avec registre vide pour les anciennes victoires. Une nouvelle traversée associe la décision à son témoin. |
| P0 | Perdre la mission suspendue en jouant un duel ou en chargeant un duo. | Comparaison du profil avant et après essai. Les codes LAB1 n’accordent aucune récompense. |
| P1 | Compter les deux pouvoirs automatiques de la fusion comme une seconde transformation. | Validation des commandes manuelles dans les deux ordres, refus des recharges, fenêtre de huit secondes et test d’expiration. |
| P1 | Réduire la protection de la fusion en esquivant. | La plus longue invulnérabilité est conservée. Le second geste d’un double ne compte pas comme un nouveau lancement. |
| P1 | Tir ou déplacement bloqué quand un doigt quitte un bouton ou que le jeu est suspendu. | Suivi des identifiants de contact, annulation et perte de capture. |
| P2 | Masquer l’héritier derrière le texte ou saturer le rendu mobile. | Frise de vague remontée, cache de 32 halos, mises à jour des compteurs limitées aux changements, résolution adaptée à la taille du canevas en mode économie. |

Une sauvegarde a été créée dans une machine virtuelle Node avec les sources du [commit 1.4.0](https://github.com/darknigthmare/son-of-a-legacy-forge/commit/1a29cd1). Le profil de contrôle contenait une Légende, 120 Essences, les deux combats secrets, la Concorde et deux points de reprise en vague 1, dont une mission avec un enfant de génération 2. La 1.5 a conservé à l’identique les héros, le brouillon, les deux points, les réglages, les statistiques, les découvertes et le solde. Aucune alerte à la lecture. Après une écriture 1.5, la tentative de l’ancien client a renvoyé `STALE_SAVE` puis le rechargement est passé en lecture seule. Les octets de la sauvegarde sont restés intacts.

## Chrome 159.0.8154.113

Tests avec Playwright Core sur des profils temporaires. Pour les parcours locaux, servir `dist` sur la boucle locale et passer cette URL en argument au script. Les deux premiers acceptent également le chemin `PLAY_SON_OF_A_LEGACY_FORGE.html`.

| Script ou parcours | Résultat observé |
|---|---|
| `node scripts/browser-qa.cjs` | Fractures, reprise autour de l’adaptation, trois gardiens, achat et G2. Sur le Web local, 192 éliminations et 483 Essences puis 413 après achat. Dans le fichier, 204 éliminations et 500 Essences puis 430. Victoires accélérées avec 100 000 PV et 5 000 dégâts. |
| `node scripts/expedition-qa.cjs` | Web local et fichier. Légende injectée, 20 000 PV, 3 000 dégâts et placement assisté sur les sceaux. Douze vagues, deux duels secrets et Concorde. Le bouton Voir l’héritage ouvre la branche et la révélation de l’enfant G2 conserve le récit de la Concorde après rechargement. Reprise et abandon tactiles vérifiés. |
| `node scripts/lineage-qa.cjs` | Trois épreuves du miroir avec une Légende de test et sans bonus de dégâts. Deux chapitres sur écran tactile émulé en déclenchant les dialogues dans le moteur. |
| `node scripts/mobile-qa.cjs` | 7 commandes accessibles en 390 × 664 puis 844 × 390. Reprise de la forge, des choix de mentor et de la vague, puis abandon avec 32 Essences. |
| `node scripts/metamorph-qa.cjs` | Comparaison répétée, puis double Feu en laboratoire. Quatre commandes au clavier avec mouvements réduits et sur écran tactile, activation des deux pouvoirs spéciaux avec un seul lancement statistique de fusion. Deux doigts sur la direction et le tir puis annulation simultanée. Contrôle du terrain logique à trois tailles. Profil inchangé. |
| Défaite sans bonus | Sélection de Pyra et du mentor après rechargements, laboratoire isolé, reprise hors ligne de la même vague. Sans tirer, une défaite, 32 Essences, Codex à 1/78 et import de l’export JSON réussi. |
| Laboratoire | Deux lectures de PRISME, vague 8, sur ordinateur et tactile émulé. Même tableau avant et après partage LAB1 sur serveur local. Même bilan dans l’édition autonome. Nyra termine en 8,3 s et Glacdance en 24,8 s. Soins utiles de 0 et 56,3 PV. Un déclenchement légendaire de chaque côté. |
| Arbre | Un profil de test sur trois générations montre les deux ascendants, l’enfant et le récit sélectionné. Les réponses aux Chroniques ont été contrôlées dans le moteur et la première réaction en navigateur. |

[Phénix vermeil](PREVIEWS/phenix-1.5.jpg) · [Arbre sur trois générations](PREVIEWS/heritage-1.5.jpg) · [Comparaison sur écran tactile émulé](PREVIEWS/laboratoire-1.5.jpg)

## Mesures et limites

Un premier passage tactile automatisé a dépassé la fenêtre de relance. La nouvelle passe relève les centres des boutons affichés et effectue les appuis par l’écran tactile de Chrome. Le compteur de fusion est resté à 1 après l’ultime. Le contrôle par deux contacts s’appuie sur les événements tactiles de Chrome.

Une première vérification de rotation supposait une largeur de rendu de 1 024 pixels en paysage. Sur la fenêtre 844 × 390 à DPR 1, le jeu occupe 693 pixels CSS. Le choix de 800 × 450 est conforme au seuil de résolution. La vérification corrigée tient compte des dimensions effectivement affichées et confirme la conservation du terrain logique de 1 280 × 720.

Scène de contrôle en laboratoire, sans simulation de dégâts, avec un boss, 25 ennemis, 50 projectiles alliés, 50 adverses, 110 particules et huit textes. Après douze images d’échauffement, 90 appels de dessin et d’actualisation de l’interface ont été chronométrés dans Chrome sans interface à DPR 1. Les durées ci-dessous indiquent la médiane et le 95e centile en millisecondes.

| Fenêtre | Canevas | Dessin | Dessin et interface | Intervalle entre images |
|---|---|---|---|---|
| Bureau 1 440 × 900 | 1 280 × 720 | 0,8 / 1,2 | 0,9 / 1,3 | 33,4 / 116,8 |
| Tactile 390 × 664 | 800 × 450 | 1,0 / 1,5 | 1,2 / 1,8 | 16,7 / 50,1 |

Des profils de test tournaient en parallèle. Le coût JavaScript et le rythme réel d’affichage sont deux mesures différentes. Ces intervalles variables empêchent de promettre 60 images par seconde. Une session sur Android et iPhone physiques, une écoute sur les haut-parleurs de ces appareils et des victoires humaines sans bonus restent à vérifier.

---

# Archive du rapport de validation — Legacy Forge 1.4.0

26 décembre 2026 · [Inventaire](docs/PROGRESSION.md) · [Bible](docs/BIBLE_JEU.md) · [Carte des Royaumes perdus](PREVIEWS/royaumes-1.4.jpg)

## Audit et corrections

| Priorité | Risque | Contrôle en 1.4 |
|---|---|---|
| P0 | Une ancienne sauvegarde ou un profil partiellement lisible pouvait perdre des données lors d’une écriture. | Migration au schéma 4, protection en lecture seule et export des données brutes en cas d’erreur. |
| P0 | La traversée supplémentaire pouvait écraser le point de reprise de la campagne initiale. | Point de reprise indépendant, tests des sceaux, des combats secrets et du choix final après rechargement. |
| P1 | 44 paires mixtes n’avaient pas de pouvoir spécifique. | 66 signatures vérifiées dans les deux ordres, import des codes et contrôle des limites en combat. |
| P1 | Les mouvements du héros et les signes avant les attaques manquaient de transitions. | Onze poses par affinité, raccord des armures, avertissements des gardiens et indications visibles en mouvements réduits. |
| P1 | Une connexion interrompue, une voix absente ou la coupure du son pouvaient nuire à la compréhension. | Cache de l’édition Web, quatre boucles incorporées au fichier autonome, texte indépendant de la synthèse locale et volumes séparés. |
| P2 | Manque de diversité des terrains, de dénouements et d’indications sur le contenu restant. | Six climats, six reliques, trois fins illustrées, guide des combats et inventaire vérifiable par le moteur. |

## Contrôles reproductibles

- `npm run qa` contrôle la syntaxe de 24 scripts, exécute 212 tests dans huit fichiers, compare les compteurs à la progression et construit le dossier `dist`. Les 6 912 cas de forge couvrent les ordres de parenté et les choix d’éducation avec une graine par cas.
- `npm run sync:standalone` reconstruit explicitement le fichier autonome. L’édition contient 23 WebP (14 113 444 octets), quatre MP3 (3 460 240 octets) et 235 dessins inventoriés dont 115 supplémentaires. Le HTML autonome pèse environ 24,38 Mo.
- Le serveur local de contrôle utilisait initialement une liste de 47 chemins. Il répondait 404 sur les trois dernières planches. Après actualisation de cette liste, le contrôle HTTP a retrouvé les 50 fichiers du manifeste et leurs empreintes SHA-256. Les deux campagnes ont ensuite été rejouées sur ce serveur.

### Sauvegardes

Deux profils de contrôle produits par les moteurs [1.2](https://github.com/darknigthmare/son-of-a-legacy-forge/commit/db80ba5) et [1.3](https://github.com/darknigthmare/son-of-a-legacy-forge/commit/2396f42) dans Node pesaient respectivement 17 759 et 19 031 octets. Chaque profil comportait deux héros, une défaite par dégâts, une victoire déclenchée pour le test, Vitalité 1, 120 Essences et une reprise de génération 2 à la vague 1. Le profil 1.3 contenait également Main tendue et les Archives à 3/3. La migration a conservé ces données. Les anciens clients ont refusé de modifier la sauvegarde plus récente avec `STALE_SAVE` et permis son export.

### Chrome 159.0.8154.113

Tests locaux avec profils éphémères. Les scripts de parcours utilisent Playwright Core et Chrome installés séparément. Fournir en argument l’URL du serveur local qui sert `dist`, ou le nom du fichier autonome pour les deux premiers scripts.

| Parcours | Résultats observés |
|---|---|
| `node scripts/browser-qa.cjs` · Web et fichier | Forge, chapitres I et III, douze vagues, trois boss, rechargements autour de l’adaptation, victoire, achat, génération 2. Web 196 victimes et 488 Essences, 418 après achat. Fichier 192 et 483, 413 après achat. Test accéléré avec 100 000 PV et 5 000 dégâts. |
| `node scripts/expedition-qa.cjs` · Web et fichier | Légende de test, douze vagues, deux sceaux, deux duels secrets, rechargement des décisions et victoire par la Concorde. 120 Essences, deux secrets enregistrés, campagne et Archives préservées. Pause, reprise et abandon tactiles. Positionnement assisté, 20 000 PV et 3 000 dégâts. |
| `node scripts/lineage-qa.cjs` · Web | Légende de test sans augmentation de puissance, trois épreuves des Archives et génération 2. Chapitres I et II en affichage mobile. |
| `node scripts/mobile-qa.cjs` · Web | Sept commandes tactiles en 390 × 664 et 844 × 390, pouvoir A, fusion, pause, rechargement et abandon. |

Un parcours Web complémentaire sans bonus a repris le choix de Pyra et celui du mentor après rechargement, vérifié l’isolation du laboratoire, puis repris la même tentative hors connexion. La défaite sans tirer a donné 32 Essences. L’export puis l’import ont conservé la découverte du Codex à 1/78.

Le contrôle visuel des hybrides a porté sur trois paires et leurs poses. Les raccords de casque et de plastron utilisent deux masques progressifs. Le cache conserve au plus 24 assemblages. Les tests de fin par simulation du moteur couvrent aussi le Refuge et l’Aube dispersée. [Capture de la Concorde, avec divulgâchage](PREVIEWS/concorde-1.4.jpg).

### Mixage et voix

[Réglages et sous-titres](PREVIEWS/mixage-1.4.jpg). Après rechargement, le volume de musique est resté à 35 %. Hors connexion, Chrome a décodé les quatre boucles de 35,68, 39,68, 39,68 et 47,68 secondes. Le test a contrôlé la sélection des morceaux, le mode muet et la réactivation. La voix locale française Microsoft Hortense a été détectée. Les 23 répliques utilisent uniquement les voix françaises déclarées locales par le navigateur. Aucun profil vocal n’est enregistré. Le contrôle numérique du signal et le décodage ne remplacent pas une écoute critique sur plusieurs systèmes.

### Performances et limites

Mesure intermédiaire en Chrome sans interface, DPR 1, canevas 1 280 × 720, avant les derniers raccords graphiques. Scène fixe avec la Gueule Composite, 25 ennemis, 50 tirs alliés, 50 tirs adverses, 110 particules, huit textes et deux reliques. Après douze images d’échauffement, 90 appels de dessin ont été mesurés par mode.

| Fenêtre | Bas | Moyen | Haut |
|---|---:|---:|---:|
| 1 440 × 900 | 1,4 / 2,1 | 1,8 / 2,5 | 1,7 / 3,1 |
| 390 × 664 tactile émulé | 1,4 / 2,1 | 1,7 / 2,2 | 1,7 / 2,6 |

Valeurs en millisecondes, médiane et 95e centile du seul appel `game.draw()`. L’intervalle entre images a atteint 16,7 à 16,8 ms en médiane et 50 à 50,1 ms au 95e centile. Ces mesures ne garantissent pas 60 images par seconde. Restent à valider sur matériel physique la chauffe, l’autonomie, Safari mobile, le mixage selon les voix installées et l’équilibre des deux campagnes jouées sans aide.

---

# Archive du rapport de validation — Legacy Forge 1.3.0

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
