# Progression de SON OF A…! — Legacy Forge

**26 décembre 2026 · [Bible du jeu](BIBLE_JEU.md) · [Rapport de validation](../QA_REPORT.md) · [Jouer](https://son-of-a-legacy-forge.vercel.app/)**

La campagne propose les trois royaumes jusqu’à la transmission d’une Légende. Le principal chantier de conception concerne maintenant ce qui rend chaque branche mémorable. Sur les 22 synergies écrites, trois changent déjà la façon de jouer la fusion. Les autres combinent les pouvoirs parentaux selon la règle commune. Les Chroniques et les souvenirs jouables sont encore au stade de la conception.

## Inventaire 1.2.0

Lecture du tableau — La deuxième colonne provient du moteur ou de l’inventaire des planches. La cible décrit le périmètre de la [bible 1.2](BIBLE_JEU.md). Chaque pourcentage mesure un type de contenu. Additionner les variantes générées, les illustrations et les chapitres donnerait un poids disproportionné aux tirages de la forge.

| Mesure | En jeu | Cible | Couverture | Comment vérifier |
|---|---:|---:|---:|---|
| Origines | 12 | 12 | 100 % | §3 · ouvrir le Codex et inspecter les fiches |
| Paires de départ | 78 | 78 | 100 % | §5 · 66 paires mixtes et 12 doubles, sans compter deux fois A × B et B × A |
| Paires mixtes | 66 | 66 | 100 % | §5 · deux Origines différentes |
| Synergies écrites | 22 | 66 | 33,3 % | §5 · les 44 autres paires mixtes reçoivent un nom généré |
| Fusions à effet distinct | 3 | 22 | 13,6 % | §5 · Braise du Voile, Lithophone et Hiver Vivant, deux ordres testés |
| Éducations | 48 | 48 | 100 % | §4 · 3 mentors × 4 disciplines × 4 événements |
| Combinaisons ordonnées | 6912 | 6912 | 100 % | §4 · 144 ordres × 48 éducations, une graine de test et un aller-retour du code par cas |
| Mutations | 6 | 6 | 100 % | §4 · les six sont observées dans les tirages de test |
| Vagues | 12 | 12 | 100 % | §6 · 4 par royaume, campagne assistée sur les deux éditions |
| Boss | 3 | 3 | 100 % | §6 · Gardien Null, Gueule Composite et Progéniteur |
| Ennemis ordinaires | 5 | 5 | 100 % | §6 · cinq silhouettes de base, dont deux unités de mêlée |
| Améliorations de mission | 15 | 15 | 100 % | §7 · le tir multiple, le bouclier et le critique sortent du tirage à leur plafond |
| Rangs permanents | 15 | 15 | 100 % | §7 · Vitalité, Puissance et Résonance, cinq rangs chacune |
| Chroniques jouables | 0 | 3 | 0 % | §8 · textes de conception, aucun choix narratif livré |
| Souvenirs transmissibles | 0 | 3 | 0 % | §8 · le dernier bilan reste visible, aucune carte souvenir active |
| Archives inversées | 0 | 3 | 0 % | §8 · trois rencontres proposées après la victoire |
| Dessins inventoriés | 64 | 67 | 95,5 % | §9 · la pose de récupération distincte de chaque boss reste à créer |
| Octets WebP | 4034246 | — | — | §9 · huit fichiers, environ 3,85 Mio avant intégration au fichier autonome |

Le taux de 33,3 % indique la part des paires mixtes écrites à la main. Le périmètre initial des fusions à effet propre est volontairement limité aux 22 noms existants. Une combinaison valide peut partager ses visuels et son comportement avec d’autres. Les taux de couverture ne mesurent ni l’équilibrage ni le temps de développement restant.

**Recalcul.** Lancer `npm run progression` pour lire les compteurs. `npm run qa` contrôle les valeurs de la colonne « En jeu » issues du [script de comptage](../scripts/progress.mjs). Le nombre de dessins par planche est inventorié manuellement, leur poids est mesuré. Les propositions du §8 et les cibles éditoriales demandent une revue humaine à chaque édition.

## Ce que le joueur peut suivre

Dans le menu, **Codex des lignées** affiche les paires présentes dans les archives sur 78, les mutations découvertes sur 6, les boss vaincus sur 3 et les rangs achetés sur 15. Choisir une Origine puis une paire prépare la forge. Le marquage « Effet unique » signale les trois nouvelles techniques. Le Laboratoire permet d’essayer une idée sans créditer l’arbre. Une paire disparaît du compteur si son dernier représentant est retiré. Les statistiques de découverte et les achats, eux, restent liés à la sauvegarde.

![Choix de Pyra et Nyx](../PREVIEWS/forge-1.2.jpg)

## Inventaire graphique de la version

Les huit fichiers sont intégrés dans l’édition autonome, le cache web et le manifeste de distribution. Une vignette et sa version agrandie comptent pour un seul dessin.

| Fichier | Dessins | Utilisation | Animation ou limite |
|---|---:|---|---|
| [Forge](../assets/forge.webp) | 1 | Accueil au Berceau Zéro | Illustration fixe avec habillage d’interface |
| [Origines](../assets/origins.webp) | 12 | Sélection des parents et codex | Portraits fixes, recadrage par carte |
| [Héritiers](../assets/heirs.webp) | 12 | Révélation, arbre et combat | Assemblage casque et armure, détails hérités et effets Canvas |
| [Bestiaire](../assets/sprites.webp) | 9 | Cinq adversaires, trois boss au repos et Essence | Déplacement piloté par le moteur |
| [Boss](../assets/bosses.webp) | 9 | Préparation, frappe et chute pour chacun | 12 poses sur 15 avec les poses au repos, soit 80 %. La récupération réutilise le repos |
| [Sols](../assets/realms.webp) | 3 | Nurserie, Déchets, Couronne | Textures fixes sous les entités mobiles |
| [Améliorations](../assets/upgrades.webp) | 16 | Quinze cartes et Résonance | Vitalité et Puissance réemploient leurs icônes de mission |
| [Fins](../assets/endings.webp) | 2 | Victoire et défaite | L’héritier joué est superposé au décor correspondant |

**Reste visuel.** La cible de 67 couvre ces huit planches et les trois récupérations. Les cycles de marche des cinq adversaires, les animations individuelles des héritiers et les futures illustrations de Chroniques restent hors de ce décompte. Contrôler chaque silhouette en niveaux de gris et sur chacun des trois sols avant de valider la direction artistique complète.

## Prochaines décisions

1. **Mesurer la première mission** sur un téléphone Android et un iPhone. Relever les erreurs de visée, les morts avant Null, la lisibilité de son deuxième cercle et les latences avec le mode économique. Comparer G1, G4 et G10.
2. **Donner une conséquence à la défaite.** Commencer par « Les noms sous le verre » et « Sous le verre ». Vérifier que la trace vient d’un événement réel et survit au transfert JSON. Prévoir une fiche lisible même si l’ancêtre a été retiré.
3. **Étendre le combat.** Tester la vapeur de Cendre Polaire, la réserve de Magnétar et le couloir de Sirène de Choc. Comparer temps de victoire et projectiles évités aux trois signatures de référence.
4. **Préparer le jeu après la victoire.** Prototyper le duel miroir de la Couronne sur une copie de la Légende. Protéger l’original lors d’une défaite ou d’une interruption.
