# Météo et décors destructibles

[Retour à la bible](BIBLE_JEU.md) · [Royaumes perdus](EXPANSION.md) · [Code](../src/weather.js) · [Tests](../tests/weather.test.mjs)

## Déclencher une aide

Deux reliques lumineuses apparaissent à chaque vague de campagne. Elles restent traversables. Les tirs du héros continuent leur course sans perdre de perçage. Les ennemis gardent la priorité de la visée automatique.

- **Deux losanges pleins** signalent une relique intacte. Touche-la avec un tir, une attaque de zone ou une attaque en ligne.
- **Un losange et une fissure** annoncent le dernier impact. Un cercle pointillé montre par avance la portée du pouvoir.
- **Une esquive à travers la relique** suffit à la briser, même si les deux losanges sont encore pleins. Sur téléphone, utilise cette option pour déclencher un effet sans changer de cible.
- **Un cercle lumineux** signale la zone active. L’arc extérieur se vide en trois secondes. Le libellé et les fragments restent visibles en mouvement réduit. Les effets cessent à la fin de la vague.

Les reliques du sol ne rapportent ni points, ni élimination, ni Essence. Les récompenses des gardiens secrets des Royaumes perdus sont indépendantes.

## Six tactiques

| Royaume | Météo | Relique | Effet et utilisation |
|---|---|---|---|
| Nurserie brisée | Pluie ionique | Capsule de veille | Les recharges de A et B avancent de 50 % plus vite dans le cercle. Active les deux pouvoirs avant d’y entrer. |
| Déchets génétiques | Brume de spores | Cœur mycélien | Le cercle restaure 3 PV par seconde avant les bonus ou malus de soin. Attire la horde à l’écart pour profiter des trois secondes. |
| Couronne de l’Unique | Braises pourpres | Sceau du régent | Le cercle absorbe jusqu’à quatre tirs ennemis, puis disparaît. Place-le entre un tireur et ton héritier. Le compteur indique ses charges restantes. |
| Verger de verre | Neige de pétales | Lotus de verre | Les ennemis ordinaires se déplacent 45 % moins vite à l’intérieur. Une entrave plus forte garde la priorité. Les boss restent libres de leurs mouvements. |
| Forges noyées | Marée de vapeur | Vanne d’air | La recharge de l’esquive avance deux fois plus vite dans le cercle. Traverse la vanne en esquive avant une nouvelle attaque du Léviathan. |
| Observatoire d’ambre | Éclipse filante | Astrolabe d’ambre | La recharge de la fusion avance 2,5 fois plus vite dans le cercle. Dépense d’abord ta fusion, puis profite d’un répit pour l’écourter. |

## Les veilleurs du décor

La Nurserie laisse dériver une capsule ailée. Les Déchets abritent un champignon flottant. Une couronne déchirée surveille le troisième royaume. Au-delà du verre, un colibri butine une fleur de cristal, un dirigeable de cuivre évacue sa vapeur et une sphère armillaire fait pivoter ses anneaux. Les deux [planches](../assets/watchers.webp) de [mouvement](../assets/flight.webp) s’alternent à six rythmes différents. Le veilleur se déplace le long des bords et s’efface près du joueur. Sa lumière baisse à l’arrivée du gardien.

Les veilleurs sont sans collision. Ils restent immobiles en mouvements réduits. La qualité basse et le contraste renforcé les masquent. Le mode automatique sur écran tactile sélectionne la qualité basse. Choisir la qualité moyenne ou haute dans les réglages pour afficher le décor animé.

## Rendu et reprise

Le moteur dessine les six silhouettes en Canvas 2D et conserve une seule vignette haute résolution par royaume actif. La météo module la lumière des bords et la densité de particules selon la vague et la présence du boss. Ces éléments d’ambiance n’infligent aucun dégât. Tous sont dessinés sous les attaques et les personnages.

| Réglage | Conséquence |
|---|---|
| Qualité basse | Jusqu’à 22 particules d’ambiance. Les grandes sources de lumière et les nappes mobiles sont désactivées. |
| Qualité moyenne ou haute | Jusqu’à 44 ou 72 particules. Les reflets, les halos périphériques et les faisceaux dépendent du royaume. |
| Mouvements réduits | Les particules d’ambiance et la projection de débris sont supprimées. Les lumières et l’éclipse restent immobiles. Le compte à rebours utile reste lisible. |
| Contraste renforcé | L’ambiance superposée s’efface. Les témoins et l’arc du cercle deviennent blancs. |

La pause arrête le compte à rebours. La reprise d’une mission replace les deux reliques intactes au début de la vague, aux mêmes coordonnées pour une même lignée. Leur position ne dépend pas de la qualité graphique. Le passage secret reçoit sa propre paire. Le Laboratoire et les Archives inversées conservent leurs règles. Les contrôles automatisés s’exécutent avec `node --test tests/weather.test.mjs`.
