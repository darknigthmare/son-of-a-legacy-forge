# Progression de SON OF A…! — Legacy Forge

**26 décembre 2026 · version 1.7.0 · [Bible du jeu](BIBLE_JEU.md) · [Rapport de validation](../QA_REPORT.md) · [Jouer](https://son-of-a-legacy-forge.vercel.app/)**

## Les cinq chantiers de la 1.7

Le point de départ est la [feuille de route de la 1.6.0](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/5df2afe/docs/PROGRESSION.md). Quatre fonctionnalités sont jouables. Le cinquième chantier demande encore deux essais physiques.

| Chantier de la bible | 1.6 | 1.7 | Preuve et limite |
|---|---|---|---|
| [Appareils mobiles](MOBILE.md) | Commandes tactiles | Diagnostic local de 30 s, rotation, son, deux doigts, mesures et tir bref | Chrome et WebKit sur ordinateur. Téléphones physiques testés **0/2**. |
| [Dernier quai](QUAI.md) | Décision illustrée | 2 missions, 2 lettres, 4 sceaux | Défense et escorte gagnées sur archives préparées, sans renfort de statistiques. |
| [Relais](ACADEMIE.md) | 24 exercices individuels | 3 gardiens par relais, 336 ordres possibles avec 8 gardiens | Construction des 336 parcours, tests de combats représentatifs et comparaison après défaite. |
| [Dernière blessure](LABORATOIRE.md) | Rejouer le duel entier | Jusqu’à 180 pas précédant le coup, 4 vitesses, curseur et repères | Recalcul d’une graine et vérification de l’impact avant lecture. |
| [Arbre](HERITAGE.md) | Une branche à la fois | 2 épingles et 31 lignes de comparaison | Permutation, rechargement, laboratoire, annulation et confirmation à la forge. |

![Comparaison des héritiers](../PREVIEWS/branches-1.7.jpg)

## Inventaire 1.7.0

Lecture du tableau — La deuxième colonne provient du moteur ou de l’inventaire des planches. La cible décrit le périmètre de la [bible 1.7](BIBLE_JEU.md). Chaque pourcentage mesure un type de contenu. Additionner les variantes générées, les illustrations et les chapitres donnerait un poids disproportionné aux tirages de la forge.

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
| Gardiens à l’Académie | 8 | 8 | 100 % | Un duel et deux exercices de salves par gardien |
| Faiblesses héréditaires | 12 | 12 | 100 % | Une faiblesse par Origine, 72 associations avec les mutations |
| Équipements | 3 | 3 | 100 % | Sceau d’ambre, Croc solaire, Bottes du vent |
| Scènes de familles | 3 | 3 | 100 % | Une scène pour chaque paire de fins différentes |
| Décisions de familles | 6 | 6 | 100 % | Deux choix par scène, suivis dans les deux autres chapitres |
| Missions du Dernier quai | 2 | 2 | 100 % | Les racines du ciel et Le passage des phares |
| Sceaux du quai | 4 | 4 | 100 % | Une victoire et une maîtrise par mission |
| Relais de trois gardiens | 336 | 336 | 100 % | Ordres avec trois gardiens distincts parmi huit, construction vérifiée |
| Thèmes musicaux | 4 | 4 | 100 % | Berceau, Fractures, Royaumes perdus et boss |
| Octets MP3 | 3460240 | — | — | Boucles de 35,68 à 47,68 secondes |
| Planches WebP | 33 | 33 | 100 % | Deux nouvelles planches de décors et de navires |
| Ennemis ordinaires | 5 | 5 | 100 % | §6 · cinq silhouettes de base, dont deux unités de mêlée |
| Améliorations de mission | 15 | 15 | 100 % | §7 · le tir multiple, le bouclier et le critique sortent du tirage à leur plafond |
| Rangs permanents | 15 | 15 | 100 % | §7 · Vitalité, Puissance et Résonance, cinq rangs chacune |
| Chroniques jouables | 3 | 3 | 100 % | §8 · deux issues et un passage facultatif par chapitre |
| Souvenirs transmissibles | 3 | 3 | 100 % | §8 · Sous le verre, Dernier souffle, Main tendue |
| Archives inversées | 3 | 3 | 100 % | §8 · défi sur une copie de la Légende |
| Dessins inventoriés | 317 | 317 | 100 % | 311 dessins de la 1.6 et 6 nouveaux |
| Octets WebP | 21085038 | — | — | Environ 20,11 Mio avant incorporation au HTML |

Les 66 associations mixtes représentent 100 % des paires d’éléments différents. Les 12 doubles conservent leurs spécialisations et gagnent une seconde activation facultative. Certains effets partagent des formes et des sons. Ces taux de couverture ne mesurent ni la variété ressentie ni le temps de développement restant.

**Recalcul.** Lancer `npm run progression` pour lire les compteurs. `npm run qa` contrôle les valeurs de la colonne « En jeu » issues du [script de comptage](../scripts/progress.mjs). Le nombre de dessins par planche est inventorié manuellement, leur poids est mesuré. Les trois épreuves et les cibles éditoriales demandent une revue humaine à chaque édition.

## Ce que le joueur peut suivre

Dans le menu, **Codex des lignées** affiche les paires présentes dans les archives sur 78, les mutations découvertes sur 6, les boss vaincus sur 3 et les rangs achetés sur 15. Choisir une Origine puis une paire prépare la forge. Le marquage « Effet unique » signale les 66 techniques mixtes, « Ultime » identifie les douze doubles dont le compteur apparaît dans le Codex. Le Codex indique aussi les souvenirs archivés, les six issues des trois premières Chroniques et le meilleur parcours du miroir. Les gardiens rencontrés, les familles réunies et leurs réponses ont leurs propres compteurs. Trois compteurs suivent les vagues, les gardiens secrets et les fins de l’expédition. Le Laboratoire permet d’essayer une idée sans créditer l’arbre. Quatre sceaux suivent les deux missions de famille. Une paire disparaît du compteur si son dernier représentant est retiré. Les statistiques de découverte et les achats, eux, restent liés à la sauvegarde.

![Choix de Pyra et Nyx](../PREVIEWS/forge-1.2.jpg)

## Inventaire graphique de la version

Les trente-trois fichiers sont intégrés dans l’édition autonome, le cache web et le manifeste de distribution. Une vignette et sa version agrandie comptent pour un seul dessin.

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
| [Sentinelles](../assets/sentinels.webp) | 16 | Huit gardiens | Mi-vie et brèche ou réaction à une blessure, avec priorité aux signaux des salves |
| [Essaim](../assets/swarm.webp) | 9 | Tireur, cellule et sangsue | Charge, recul, oscillation et division |
| [Veilleurs](../assets/watchers.webp) et [Vol](../assets/flight.webp) | 12 | Six motifs de décor | Deux poses par royaume, immobiles en mouvements réduits, absents en économie ou contraste renforcé |
| [Deux registres](../assets/crossroads.webp) | 3 | Dialogues et journal | Une illustration fixe par rencontre |
| [Navire](../assets/ark.webp) | 4 | Dernier quai, combat et lettres | Version enracinée ou libre, intacte ou abîmée à mi-vie |
| [Quai et ciel](../assets/harbour.webp) | 2 | Deux arènes et lancement de mission | Décors fixes, repères de jeu dessinés en Canvas et fond uni en contraste renforcé |

**Lecture artistique.** Le périmètre des douze armures couvre les affinités de base. Le moteur assemble le casque et le corps de deux affinités à la volée. Les tireurs et les sangsues anticipent leur tir quand la cible est à portée. Le décor garde les mêmes collisions dans tous les réglages. Les variantes temporelles, les changements d’échelle et les effets Canvas ne sont pas comptés comme de nouveaux dessins.

![Archives inversées](../PREVIEWS/miroir-1.3.jpg)

## Suite conseillée

1. **Éprouver le jeu sur Android et iPhone.** Reprendre la même sauvegarde importée, tester deux doigts, blocage écran, écoute réelle et dix minutes de combat. Comparer les relevés du diagnostic.
2. **Jouer les deux autres conflits familiaux.** Donner à la clef un défi de passage et à la lanterne une recherche nocturne, avec une mission différente pour chaque décision.
3. **Relier les deux routes du quai.** Après les quatre sceaux, réunir les enfants des deux navires et leur faire choisir la prochaine destination du Verger.
4. **Transformer une blessure en exercice.** Depuis le ralenti, tenter soi-même une esquive à la place du pilote puis comparer les PV préservés.
5. **Donner une mémoire au relais.** Garder le meilleur passage de chaque trio à équipement constant et montrer les progrès du joueur pour chaque gardien.
