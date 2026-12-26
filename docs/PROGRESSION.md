# Progression de SON OF A…! — Legacy Forge

**26 décembre 2026 · version 1.5.0 · [Bible du jeu](BIBLE_JEU.md) · [Rapport de validation](../QA_REPORT.md) · [Jouer](https://son-of-a-legacy-forge.vercel.app/)**

## Les cinq chantiers de la 1.5

Point de départ vérifiable dans [l’inventaire 1.4.0](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/1a29cd1/docs/PROGRESSION.md). La couverture décrit le contenu disponible dans cette édition du jeu.

| Chantier de la bible | 1.4 | 1.5 | Vérification |
|---|---|---|---|
| [Métamorphoses](METAMORPHOSES.md) | Armure de fusion | 12 formes légendaires | Déclencher les deux pouvoirs puis la fusion en huit secondes. Quatre impulsions par transformation complète. |
| [Doubles](DOUBLES.md) | 12 spécialisations | 12 ultimes | Relancer entre 0,25 et 3 secondes. La recharge augmente de cinq secondes. |
| [Héritage](HERITAGE.md) | Fins globales | Trois récits transmissibles | Trois lettres de naissance, neuf variantes de scène et dix-huit réponses. |
| [Laboratoire](LABORATOIRE.md) | Essai individuel | Deux arènes comparables | Douze vagues au choix, trois pilotes et reproduction locale du duo par code LAB1. |
| Graphismes et mobile | 11 poses par affinité | 14 poses par affinité | 36 nouveaux dessins. Le mode économie adapte le canevas. Validation tactile émulée, recette physique à faire. |

![Le Phénix vermeil](../PREVIEWS/phenix-1.5.jpg)

## Inventaire 1.5.0

Lecture du tableau — La deuxième colonne provient du moteur ou de l’inventaire des planches. La cible décrit le périmètre de la [bible 1.5](BIBLE_JEU.md). Chaque pourcentage mesure un type de contenu. Additionner les variantes générées, les illustrations et les chapitres donnerait un poids disproportionné aux tirages de la forge.

| Mesure | En jeu | Cible | Couverture | Comment vérifier |
|---|---:|---:|---:|---|
| Origines | 12 | 12 | 100 % | §3 · ouvrir le Codex et inspecter les fiches |
| Formes légendaires | 12 | 12 | 100 % | Forme de chaque élément dans le Codex et sur la révélation. |
| Ultimes des doubles | 12 | 12 | 100 % | Chaque paire de même élément dispose d’un second geste propre. |
| Paires de départ | 78 | 78 | 100 % | §5 · 66 paires mixtes et 12 doubles, sans compter deux fois A × B et B × A |
| Paires mixtes | 66 | 66 | 100 % | §5 · deux Origines différentes |
| Synergies écrites | 66 | 66 | 100 % | §5 · toutes les paires mixtes vérifiables dans le guide, douze doubles à part |
| Fusions à effet distinct | 66 | 66 | 100 % | §5 · 44 créations et 22 signatures préservées |
| Éducations | 48 | 48 | 100 % | §4 · 3 mentors × 4 disciplines × 4 événements |
| Combinaisons ordonnées | 6912 | 6912 | 100 % | §4 · 144 ordres × 48 éducations, une graine de test et un aller-retour du code par cas |
| Mutations | 6 | 6 | 100 % | §4 · les six sont observées dans les tirages de test |
| Royaumes | 6 | 6 | 100 % | §6 et §8 · trois par campagne |
| Vagues | 24 | 24 | 100 % | Les deux duels facultatifs sont comptés séparément. |
| Boss | 8 | 8 | 100 % | Trois premiers gardiens et cinq nouveaux adversaires majeurs. |
| Boss secrets | 2 | 2 | 100 % | L’Orchidée et le Péager, inclus dans les huit boss. |
| Fins des Royaumes perdus | 3 | 3 | 100 % | Refuge, Aube dispersée, Concorde |
| Climats et reliques | 6 | 6 | 100 % | Six ambiances et six effets temporaires de terrain. |
| Thèmes musicaux | 4 | 4 | 100 % | Berceau, Fractures, Royaumes perdus et boss |
| Octets MP3 | 3460240 | — | — | Boucles de 35,68 à 47,68 secondes |
| Planches WebP | 26 | 26 | 100 % | 23 anciennes et trois planches de métamorphose |
| Ennemis ordinaires | 5 | 5 | 100 % | §6 · cinq silhouettes de base, dont deux unités de mêlée |
| Améliorations de mission | 15 | 15 | 100 % | §7 · le tir multiple, le bouclier et le critique sortent du tirage à leur plafond |
| Rangs permanents | 15 | 15 | 100 % | §7 · Vitalité, Puissance et Résonance, cinq rangs chacune |
| Chroniques jouables | 3 | 3 | 100 % | §8 · deux issues et un passage facultatif par chapitre |
| Souvenirs transmissibles | 3 | 3 | 100 % | §8 · Sous le verre, Dernier souffle, Main tendue |
| Archives inversées | 3 | 3 | 100 % | §8 · défi sur une copie de la Légende |
| Dessins inventoriés | 271 | 271 | 100 % | 235 dessins de la version 1.4 et 36 nouveaux |
| Octets WebP | 16975070 | — | — | Environ 16,19 Mio avant incorporation au HTML |

Les 66 associations mixtes représentent 100 % des paires d’éléments différents. Les 12 doubles conservent leurs spécialisations et gagnent une seconde activation facultative. Certains effets partagent des formes et des sons. Ces taux de couverture ne mesurent ni la variété ressentie ni le temps de développement restant.

**Recalcul.** Lancer `npm run progression` pour lire les compteurs. `npm run qa` contrôle les valeurs de la colonne « En jeu » issues du [script de comptage](../scripts/progress.mjs). Le nombre de dessins par planche est inventorié manuellement, leur poids est mesuré. Les trois épreuves et les cibles éditoriales demandent une revue humaine à chaque édition.

## Ce que le joueur peut suivre

Dans le menu, **Codex des lignées** affiche les paires présentes dans les archives sur 78, les mutations découvertes sur 6, les boss vaincus sur 3 et les rangs achetés sur 15. Choisir une Origine puis une paire prépare la forge. Le marquage « Effet unique » signale les 66 techniques mixtes, « Ultime » identifie les douze doubles dont le compteur apparaît dans le Codex. Le Codex indique aussi les souvenirs archivés, les six issues narratives et le meilleur parcours du miroir. Trois compteurs suivent les vagues, les gardiens secrets et les fins de l’expédition. Le Laboratoire permet d’essayer une idée sans créditer l’arbre. Une paire disparaît du compteur si son dernier représentant est retiré. Les statistiques de découverte et les achats, eux, restent liés à la sauvegarde.

![Choix de Pyra et Nyx](../PREVIEWS/forge-1.2.jpg)

## Inventaire graphique de la version

Les vingt-six fichiers sont intégrés dans l’édition autonome, le cache web et le manifeste de distribution. Une vignette et sa version agrandie comptent pour un seul dessin.

| Fichier | Dessins | Utilisation | Animation ou limite |
|---|---:|---|---|
| [Forge](../assets/forge.webp) | 1 | Accueil au Berceau Zéro | Illustration fixe avec habillage d’interface |
| [Origines](../assets/origins.webp) | 12 | Sélection des parents et codex | Portraits fixes, recadrage par carte |
| [Héritiers](../assets/heirs.webp) | 12 | Révélation, arbre et combat | Assemblage casque et armure, détails hérités et effets Canvas |
| [Bestiaire](../assets/sprites.webp) | 9 | Cinq adversaires, trois boss au repos et Essence | Déplacement piloté par le moteur |
| [Boss](../assets/bosses.webp) | 9 | Préparation, frappe et chute pour chacun | Les poses de repos et de récupération figurent dans deux autres planches |
| [Sols](../assets/realms.webp) | 3 | Nurserie, Déchets, Couronne | Textures fixes sous les entités mobiles |
| [Améliorations](../assets/upgrades.webp) | 16 | Quinze cartes et Résonance | Vitalité et Puissance réemploient leurs icônes de mission |
| [Fins](../assets/endings.webp) | 2 | Victoire et défaite | L’héritier joué est superposé au décor correspondant |
| [Mouvements](../assets/motion.webp) | 16 | Treize poses d’adversaires et trois récupérations de boss | Attaque et déplacement, ouverture des ailes ou déformation de la cellule selon le type |
| [Course](../assets/stride.webp) | 12 | Un dessin de foulée par affinité | Sert à la foulée, avec les planches Appui et Passage |
| [Frappe](../assets/strike.webp) | 12 | Un dessin d’attaque par affinité | Activation selon le tir et les pouvoirs |
| [Ascension](../assets/ascended.webp) | 12 | Transformation pendant les 5,5 s de fusion | Assemblage des couleurs parentales, couronne et armure |
| [Chroniques](../assets/chroniques.webp) | 4 | Trois pages et le miroir | Illustrations fixes, réutilisées dans le journal et les bilans |

| [Appui](../assets/plant.webp) et [Passage](../assets/pass.webp) | 24 | Deux dessins complémentaires par affinité | Course en six temps avec alternance symétrique |
| [Armement](../assets/windup.webp) et [Impact](../assets/release.webp) | 24 | Préparation et fin de la frappe | Synchronisées à la cadence de tir |
| [Esquive](../assets/dash.webp) | 12 | Plongeon pendant la brève invulnérabilité | Pose visible également dans la forge |
| [Éveil](../assets/awaken.webp) et [Élévation](../assets/rise.webp) | 24 | Transition vers l’armure de fusion | Déclenchée une fois au début de la fusion |
| [Royaumes perdus](../assets/lost.webp) | 3 | Trois nouvelles arènes | Objets et climats dessinés dans le moteur |
| [Gardiens](../assets/lost-bosses.webp) | 25 | Cinq gardiens | Cinq poses par adversaire |
| [Envol](../assets/legend.webp), [Concentration](../assets/guard.webp) et [Plongeon](../assets/dive.webp) | 36 | Formes légendaires des douze affinités | Les ailes se replient avant chaque impulsion. |
| [Épilogues](../assets/epilogues.webp) | 3 | Choix final de l’expédition | Une illustration fixe par fin |

**Lecture artistique.** Le périmètre des douze armures couvre les affinités de base. Le moteur assemble le casque et le corps de deux affinités à la volée. La Sangsue alterne sa forme de base et une attaque, les cycles des marcheurs utilisent quelques images clés. Les variantes temporelles, les changements d’échelle et les effets Canvas ne sont pas comptés comme de nouveaux dessins.

![Archives inversées](../PREVIEWS/miroir-1.3.jpg)

## Suite conseillée

1. **Tester la première mission sur iPhone et Android** avec le son puis sans son. Observer les reprises, les appuis simultanés et les morts avant Null.
2. **Ajouter un entraînement de gardiens** après la première rencontre, avec répétition volontaire des salves difficiles et aucun gain d’Essence.
3. **Faire jouer la faiblesse héritée au laboratoire** dans une épreuve facultative avec contre-mesure explicite. Mesurer son effet à graine égale.
4. **Écrire la rencontre des deux registres** pour un descendant réunissant des parents de deux fins différentes. Préserver le récit des lignées sans témoin.
5. **Comparer les styles de jeu** à travers des séries de graines fixes. Distinguer une victoire régulière d’un tirage particulièrement favorable.
