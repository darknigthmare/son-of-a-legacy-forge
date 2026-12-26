# Les douze doubles

[Retour au jeu](../README.md) · [Bible](BIBLE_JEU.md) · [Fusions mixtes](FUSIONS.md)

## Un geste de plus

Sélectionne deux fois la même Origine ou choisis deux parents qui transmettent le même élément. Sur la fiche de révélation, relève le nom de l’ultime. Une éventuelle mutation du troisième brin ne retire pas ce pouvoir.

1. Lance la fusion avec **R** ou le bouton tactile **F**. Les deux pouvoirs parentaux se déclenchent comme d’habitude.
2. Après un quart de seconde, une indication dorée apparaît avec le nom de l’ultime, son coût et un compte à rebours. Relâche la commande et appuie une seconde fois pour l’utiliser. Sur écran tactile, le jeu vise l’ennemi le plus proche quand le pouvoir demande une cible.
3. Chaque ultime ajoute **5 secondes** au délai de récupération restant de la fusion. Ignore le second geste si tu préfères récupérer la fusion plus tôt.

La fenêtre se ferme **3 secondes après le premier appui**, à la fin de la vague ou dès que la fusion ordinaire redevient disponible. La pause suspend le compte à rebours. Une reprise depuis une sauvegarde restitue le délai enregistré et recommence le combat de la vague sans réactiver les effets temporaires.

Tu peux combiner l’ultime et la forme légendaire. Utilise A et B puis la fusion en huit secondes. L’ultime reste facultatif et la métamorphose continue pendant sa durée normale. La relance ne compte qu’une fois avec la première activation dans les Archives.

## Choisir son moment

| Double | Ultime | Décision en combat |
|---|---|---|
| Pyra · Feu | Fournaise blanche | Attends que les deux salves aient embrasé un groupe. Jusqu’à cinq foyers proches de la visée explosent. Si personne ne brûle, vise directement le sol pour une explosion unique. |
| Nyx · Ombre | Fil de nuit | Traverse une ligne ennemie puis reviens au premier cercle. Le retour coupe les adversaires entre les deux positions et protège brièvement ton arrivée. |
| Bront · Pierre | Citadelle | Place le rempart sur un passage étroit. Il reste trois secondes, absorbe huit tirs et repousse chaque ennemi ordinaire une fois. Les boss peuvent le franchir. |
| Volt-9 · Foudre | Circuit fermé | Vise un flanc du groupe. L’arc rejoint jusqu’à six cibles de proche en proche et revient sur la première si elle survit. Une cible isolée reçoit aussi une seconde décharge. |
| Glacia · Glace | Rosace polaire | Sacrifie le ralentissement de quatre cibles au maximum pour produire cinq éclats par cible. Sans ennemi ralenti, une seule rosace éclot au point visé. |
| Verdance · Nature | Jardin de vie | Immobilise les poursuivants dans le cercle. Reviens à chaque pulsation pour recevoir jusqu’à trois soins de 7 PV de base. |
| Abyss · Abysses | Lame de fond | Rassemble les ennemis ordinaires pendant une seconde, puis frappe la zone et repousse les survivants. Les boss résistent à l’attraction. |
| Echo · Son | Contrechant | La première fusion nettoie déjà les projectiles. Attends la prochaine salve pour en renvoyer huit au maximum. En l’absence de tirs, une onde repousse les ennemis proches. |
| Vesper · Esprit | Veilleurs | Deux gardiens suivent tes mouvements et lancent chacun jusqu’à trois traits guidés. Leurs impacts rendent des PV. |
| Aion · Temps | Seconde volée | Utilise tes deux pouvoirs parentaux et ton esquive avant la relance pour les récupérer tous les trois immédiatement. La fusion conserve son propre délai. |
| Fang · Fauve | Curée | Prépare une cible sérieusement blessée. Le bond cherche la plus faible proportion de vie à portée. Le coup fatal rend l’esquive. En l’absence de proie, le bond reste court. |
| Mantis-9 · Bio-mécanique | Incubateur | Laisse le venin gagner le groupe. Jusqu’à quatre poisons sont consommés, chacun libère deux parasites guidés. Sans hôte, un dard perforant amorce l’infection. |

## Vérifier l’équilibre

Dans le laboratoire, oppose deux copies du même héritier sur une même vague et une même graine. Fais une mesure avec la seconde activation, puis désactive-la pour comparer le soin utile, les tirs interceptés et les dégâts. Essaie aussi une vague de boss pour mesurer le prix des cinq secondes supplémentaires.

Le [module de combat](../src/pure.js) lit les deux pouvoirs parentaux sans modifier les codes génétiques. Les [tests dédiés](../tests/pure.test.mjs) couvrent les 144 ordres de sélection, chaque ultime, la pause, les transitions, la restauration et les déclenchements sans cible.
