# Progression de SON OF A…! — Legacy Forge

**26 décembre 2026 · version 1.3.0 · [Bible du jeu](BIBLE_JEU.md) · [Rapport de validation](../QA_REPORT.md) · [Jouer](https://son-of-a-legacy-forge.vercel.app/)**

La 1.3.0 ajoute les cinq chantiers proposés après la [1.2.0](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/db80ba5/docs/PROGRESSION.md). La campagne jouable est suivie d’une traversée facultative en sens inverse. La qualité de l’équilibrage et le confort sur téléphone physique restent à mesurer.

| Chantier de la bible | 1.2 | 1.3 | Critère retenu |
|---|---:|---:|---|
| Souvenirs parentaux | 0/3 | 3/3 | Un événement mesuré crée une trace, le descendant peut l’équiper. |
| Effets de fusion | 3/22 | 22/22 | Chaque association nommée répond à son propre test dans les deux ordres. |
| Animation | 12/15 poses de boss | 15/15 | Le repos, l’anticipation, la frappe, la récupération et la chute ont des dessins distincts. |
| Chroniques | 0/3 | 3/3 | Six décisions possibles, une réponse par chapitre et par héros. |
| Archives inversées | 0/3 | 3/3 | Reflet, défense du Clone, transmission et combat avec le prototype. |

![Trois scènes des Chroniques](../PREVIEWS/chroniques-1.3.jpg)

## Inventaire 1.3.0

Lecture du tableau — La deuxième colonne provient du moteur ou de l’inventaire des planches. La cible décrit le périmètre de la [bible 1.3](BIBLE_JEU.md). Chaque pourcentage mesure un type de contenu. Additionner les variantes générées, les illustrations et les chapitres donnerait un poids disproportionné aux tirages de la forge.

| Mesure | En jeu | Cible | Couverture | Comment vérifier |
|---|---:|---:|---:|---|
| Origines | 12 | 12 | 100 % | §3 · ouvrir le Codex et inspecter les fiches |
| Paires de départ | 78 | 78 | 100 % | §5 · 66 paires mixtes et 12 doubles, sans compter deux fois A × B et B × A |
| Paires mixtes | 66 | 66 | 100 % | §5 · deux Origines différentes |
| Synergies écrites | 22 | 66 | 33,3 % | §5 · les 44 autres paires mixtes reçoivent un nom généré |
| Fusions à effet distinct | 22 | 22 | 100 % | §5 · 19 créations et 3 signatures préservées |
| Éducations | 48 | 48 | 100 % | §4 · 3 mentors × 4 disciplines × 4 événements |
| Combinaisons ordonnées | 6912 | 6912 | 100 % | §4 · 144 ordres × 48 éducations, une graine de test et un aller-retour du code par cas |
| Mutations | 6 | 6 | 100 % | §4 · les six sont observées dans les tirages de test |
| Vagues | 12 | 12 | 100 % | §6 · 4 par royaume, campagne assistée sur les deux éditions |
| Boss | 3 | 3 | 100 % | §6 · Gardien Null, Gueule Composite et Progéniteur |
| Ennemis ordinaires | 5 | 5 | 100 % | §6 · cinq silhouettes de base, dont deux unités de mêlée |
| Améliorations de mission | 15 | 15 | 100 % | §7 · le tir multiple, le bouclier et le critique sortent du tirage à leur plafond |
| Rangs permanents | 15 | 15 | 100 % | §7 · Vitalité, Puissance et Résonance, cinq rangs chacune |
| Chroniques jouables | 3 | 3 | 100 % | §8 · deux issues et un passage facultatif par chapitre |
| Souvenirs transmissibles | 3 | 3 | 100 % | §8 · Sous le verre, Dernier souffle, Main tendue |
| Archives inversées | 3 | 3 | 100 % | §8 · défi sur une copie de la Légende |
| Dessins inventoriés | 120 | 120 | 100 % | §9 · les 64 dessins historiques et 56 nouveaux |
| Octets WebP | 7145602 | — | — | §9 · treize fichiers, environ 6,81 Mio avant incorporation au HTML |

Le taux de 33,3 % indique la part des paires mixtes écrites à la main. Le périmètre initial des fusions à effet propre est volontairement limité aux 22 noms existants. Une combinaison valide peut partager ses visuels et son comportement avec d’autres. Les taux de couverture ne mesurent ni l’équilibrage ni le temps de développement restant.

**Recalcul.** Lancer `npm run progression` pour lire les compteurs. `npm run qa` contrôle les valeurs de la colonne « En jeu » issues du [script de comptage](../scripts/progress.mjs). Le nombre de dessins par planche est inventorié manuellement, leur poids est mesuré. Les trois épreuves et les cibles éditoriales demandent une revue humaine à chaque édition.

## Ce que le joueur peut suivre

Dans le menu, **Codex des lignées** affiche les paires présentes dans les archives sur 78, les mutations découvertes sur 6, les boss vaincus sur 3 et les rangs achetés sur 15. Choisir une Origine puis une paire prépare la forge. Le marquage « Effet unique » signale les 22 techniques spéciales. Le Codex indique aussi les souvenirs archivés, les six issues narratives et le meilleur parcours du miroir. Le Laboratoire permet d’essayer une idée sans créditer l’arbre. Une paire disparaît du compteur si son dernier représentant est retiré. Les statistiques de découverte et les achats, eux, restent liés à la sauvegarde.

![Choix de Pyra et Nyx](../PREVIEWS/forge-1.2.jpg)

## Inventaire graphique de la version

Les treize fichiers sont intégrés dans l’édition autonome, le cache web et le manifeste de distribution. Une vignette et sa version agrandie comptent pour un seul dessin.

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
| [Course](../assets/stride.webp) | 12 | Un dessin de foulée par affinité | Alternance repos, appui et appui symétrique |
| [Frappe](../assets/strike.webp) | 12 | Un dessin d’attaque par affinité | Activation selon le tir et les pouvoirs |
| [Ascension](../assets/ascended.webp) | 12 | Transformation pendant les 5,5 s de fusion | Assemblage des couleurs parentales, couronne et armure |
| [Chroniques](../assets/chroniques.webp) | 4 | Trois pages et le miroir | Illustrations fixes, réutilisées dans le journal et les bilans |

**Lecture artistique.** Le périmètre des douze armures couvre les affinités de base. Le moteur assemble le casque et le corps de deux affinités à la volée. La Sangsue alterne sa forme de base et une attaque, les cycles des marcheurs utilisent quelques images clés. Les variantes temporelles, les changements d’échelle et les effets Canvas ne sont pas comptés comme de nouveaux dessins.

![Archives inversées](../PREVIEWS/miroir-1.3.jpg)

## Suite conseillée

1. **Mesurer la première mission** sur Android et iPhone. Relever les erreurs de visée, les morts avant Null, la lecture de sa deuxième salve et les temps d’image des qualités basse et haute. Comparer les générations 1, 4 et 10.
2. **Donner une identité à davantage de paires** en choisissant trois des 44 confluences procédurales. Comparer les dégâts et les projectiles évités aux 22 signatures avant d’étendre le système.
3. **Approfondir la mise en scène** avec une transition de transformation dessinée image par image, des courses de profil, un geste de récupération pour les héritiers et un épilogue illustré propre à chaque don.
4. **Jouer les conséquences** en faisant réagir une rencontre de la branche suivante au choix du parent. Préserver le droit de passer la scène et l’équilibre des nouveaux profils.
