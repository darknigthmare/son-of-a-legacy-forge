# Les douze métamorphoses légendaires

[Retour au jeu](../README.md) · [Bible](BIBLE_JEU.md) · [Doubles](DOUBLES.md) · [Laboratoire](LABORATOIRE.md)

## Essayer la troisième forme

1. Dans la forge, choisis Pyra et Bront puis termine l’éducation de leur enfant. Le bouton **Légende** montre une métamorphose de l’élément dominant. Le Codex donne accès aux douze fiches.
2. En combat, garde la fusion prête. Déclenche les deux pouvoirs parentaux avec **1** et **2**, ou **A** et **B** sur mobile. Tu peux inverser l’ordre.
3. Avant que huit secondes se soient écoulées depuis le premier pouvoir, utilise **R** ou **F**. L’indication sous la vie rappelle la touche manquante. Les activations automatiques et les tentatives bloquées par la recharge ne comptent pas.
4. L’armure de fusion laisse apparaître la forme légendaire. En 5,5 secondes, ses ailes se replient et s’ouvrent quatre fois, à 1 s, 2,4 s, 3,8 s et 5,2 s. Le compteur sous la vie suit ces impulsions. Sans cible, les coups ciblés peuvent être perdus. Une fusion lancée seule garde ses effets habituels.
5. Avec deux pouvoirs de même élément, un nouvel appui sur la fusion entre 0,25 et 3 secondes ajoute l’ultime. Le second geste coûte cinq secondes de recharge et ne redémarre jamais la métamorphose.

La transformation est disponible dès la première mission. Le titre permanent de Légende demande de vaincre le Progéniteur. Une pause fige les délais. Une reprise au début d’une vague restaure les recharges du point de reprise sans réactiver les effets temporaires.

![Les douze formes](../assets/legend.webp)

| Affinité | Forme | Effet de chaque impulsion |
|---|---|---|
| Feu | Phénix vermeil | Une braise explose sur la cible la plus proche. |
| Ombre | Éclipse ailée | Une lame traque la cible la plus blessée et te rend une part des dégâts. |
| Pierre | Colosse de géode | Une secousse repousse et étourdit les ennemis proches. |
| Foudre | Faucon d’orage | La foudre traverse trois ennemis de proche en proche. |
| Glace | Vouivre de givre | Le gel ralentit les ennemis alentour et brise deux tirs proches. |
| Nature | Cerf des sources | Des racines immobilisent les ennemis proches et te rendent 2 % des PV maximum. |
| Abysses | Prince des marées | Trois vagues traversent les ennemis et les repoussent. |
| Son | Séraphine du chœur | Une onde sonore détruit trois tirs alentour et blesse dans un large rayon. |
| Esprit | Passeur des âmes | Deux esprits guidés transpercent les ennemis en te soignant. |
| Temps | Oracle solaire | Le temps freine les projectiles hostiles et rend 0,7 s de recharge aux deux pouvoirs. |
| Fauve | Griffon solaire | Les griffes lacèrent les cibles au contact et rendent 0,5 s d’esquive. |
| Bio-mécanique | Scarabée royal | Cinq dards empoisonnés se déploient en éventail. |

## Repères graphiques

Trois planches de 1 448 × 1 086 pixels produites avec OpenAI Imagegen d’après les sprites du projet, encodées en WebP avec Sharp. Les douze poses de chaque planche suivent le même ordre de lecture. L’animation est dessinée dans le jeu, avec des instants d’impact pilotés par la simulation. Les mouvements réduits figent la pose légendaire tout en conservant les quatre effets. Les douze silhouettes restent entières pour que les ailes restent reconnaissables en arène.

- [Envol](../assets/legend.webp) à partir de la planche d’élévation 1.4.
- [Concentration](../assets/guard.webp) et [Plongeon](../assets/dive.webp) à partir de l’Envol.
- [Découpe](../src/art.js), [dessin](../src/render.js), [mécaniques](../src/legend.js) et [tests](../tests/legend.test.mjs).

<details>
<summary>Consignes originales des trois planches</summary>

### Envol

Use this exact reference as the cast and the established graphic style of a 2D game. Redesign each hero as a spectacular THIRD AND FINAL LEGENDARY METAMORPHOSIS for its element. Create one polished transparent game sprite sheet in landscape 4:3 aspect ratio, precisely 12 entirely separate fully visible sprites centered in exactly FOUR columns and THREE rows of invisible equally sized square cells. No text letters logos grid lines background or ground. Transparent throughout including between sprites. Every figure must fit in the central 85% of its cell, generous clear padding all around all effects, no cutoffs or contact between figures. Match the reference order, chibi proportions, dark mask with two glowing white eyes, high contrast thick black outline, bright colored rim highlights, jewel tones, hand inked cel shading and finely painted luminous faceted metal accents. Each new mythic form is a DIFFERENT powerful full body compact winged guardian deity, hovering forward with talons/fists out and feet together, more elaborate and feral than the original. Each has a distinct strong silhouette with gold filigree. ROW 1: a scarlet phoenix knight with flame feather crest; violet eclipse imp with bat wings and black crescent horns; monumental dark amber golem knight with massive gemstone pauldrons; cyan thunder falcon with electric forked feather crown. ROW 2: diamond blue crystalline ice dragon; green forest stag with golden branch antlers; sapphire sea serpent with trident helmet and fin wings; magenta music angel with floating pink concentric rings. ROW 3: lavender wraith knight with ghostly white antler mask; golden clockwork oracle integrated with a sun dial and wings of cogs; majestic tangerine winged lion with flowing mane; acid green mechanical horned beetle with segmented wing cases. No circles or frames around them. Each sprite readable even at 72px.

### Concentration

Use the provided image as an exact animation model sheet. These are our 12 game sprite designs. Make a THIRD FRAME connecting the flight and attack cycle. Identical transparent 4:3 landscape image neatly divided into 4 columns by 3 rows. 12 game sprites identical order, size and color scheme as input, same magnificent gilded masks and elemental attributes. Change ALL poses clearly and consistently to a gathering guard, wings folded close around the shoulders, both arms cupped in front of their chest forming a bright luminous orb of their elemental energy, heads slightly bowed, body coiled ready to attack, knees bent. Keep each sprite centered WITH EMPTY SPACE OF 8 PERCENT ON ALL SIDES WITHIN EACH OF ITS OWN 12 CELLS to separate from neighbours and sheet edges. No background, no cast shadows, no text, no gridlines or close up. Transparent alpha channel, sharp black ink contours and premium cel shading, super deformed chibi proportion.

### Plongeon

Use the provided image as an exact animation model sheet. These are our 12 game sprite designs. Make a SECOND FRAME of the flight and attack cycle. Identical transparent 4:3 landscape image neatly divided into 4 columns by 3 rows. 12 game sprites identical order, size and color scheme as input, same magnificent gilded masks and elemental attributes. Change ALL poses clearly and consistently to a fast swooping dive, wings raised in a high V, the knight's left glowing fist raised high and the right fist thrust forward at the viewer, body leaning down, tucked feet, energy gathering in their glowing forward palms. A powerful dynamic pose. Keep each sprite centered WITH EMPTY SPACE OF 8 PERCENT ON ALL SIDES WITHIN EACH OF ITS OWN 12 CELLS to separate from neighbours and sheet edges. No background, no cast shadows, no text, no gridlines or close up. Transparent alpha channel, sharp black ink contours and premium cel shading, super deformed chibi proportion.

</details>
