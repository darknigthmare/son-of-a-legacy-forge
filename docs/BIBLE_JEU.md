# SON OF A…! — Legacy Forge

## Bible du jeu · édition de conception 1.2.0

> **Que transmettrait un héros qui n’a jamais gagné ?**
>
> Une défaite peut devenir le premier souvenir d’une dynastie.

Ce document prolonge la bible du 13 décembre 2026. Le [bilan de progression](PROGRESSION.md) suit séparément la livraison et les preuves de test. L’inventaire part du moteur 1.1.0 conservé dans `58ea280`. Les sections marquées **En jeu** intègrent les changements de la version 1.2.0.

| Repère | Ce que le lecteur peut en déduire |
|---|---|
| **En jeu** | Règle ou donnée repérée dans les sources de référence. Une description en jeu peut être plus ambitieuse que son effet réel. |
| **Direction** | Intention de conception à conserver lors des prochaines décisions. |
| **Proposition** | Nouveau contenu à prototyper et à valider avant de l’intégrer à la campagne. Les valeurs sont des points de départ pour les essais. |

**Lecture rapide** · [Promesse](#promesse) · [Monde](#monde) · [Origines](#origines) · [Forge](#forge) · [Synergies](#synergies) · [Fractures](#fractures) · [Progression](#progression) · [Chroniques](#chroniques) · [Direction artistique](#art) · [Validation](#validation)

<a id="promesse"></a>

## 1. Une partie, trois échelles de décision

**Concept fondateur.** Le 22 août 2026, l’idée était de **sélectionner deux personnages et obtenir leur enfant**, puis de jouer avec lui. La piste historique de 3D stylisée demeure une référence de volume. Le jeu actuel emploie un moteur autonome Canvas 2D et douze créations originales. Sa génétique est une fiction ludique. Les gènes récessifs et la personnalité figuraient dans le concept historique. L’événement fondateur, les traits et le Troisième brin en réalisent une partie limitée.

**Les cinq piliers de la bible initiale** restent une filiation visible, des héritiers singuliers, une éducation décisive, un combat qui éprouve le mélange et une dynastie durable.

**Direction.** Un action-roguelite solo en vue de dessus, jouable au clavier et à la souris ou avec deux pouces. La forge est une promesse que l’arène permet d’éprouver. L’enfant de Pyra et de Nyx doit pouvoir faire ce que ses parents faisaient séparément, puis trouver son propre geste. La dynastie garde la trace de ce geste pour la génération suivante.

| Échelle | Question du joueur | Conséquence recherchée |
|---|---|---|
| Une seconde | Puis-je traverser la ligne de tir ou dois-je l’effacer ? | Une esquive bien placée sauve un pouvoir pour le prochain groupe. |
| Une mission | Quelle faiblesse de mon héritier vais-je compenser ? | À chaque choix d’amélioration, un avantage immédiat concurrence une spécialisation future. |
| Plusieurs générations | Qui mérite de devenir l’ancêtre de ma prochaine branche ? | Un personnage vaincu reste un parent viable. Une Légende est une possibilité supplémentaire. |

**En jeu.** La campagne enchaîne deux parents, trois décisions d’éducation, une graine, une révélation, douze vagues, un bilan et l’archive. La défaite peut écourter la mission. Dans les deux cas, le joueur peut rejouer l’héritier ou l’utiliser comme parent. Le Laboratoire libre sert à essayer une combinaison. Son résultat ne verse pas d’Essence et n’archive pas la mission.

**Direction.** Le laboratoire doit permettre une expérience réversible. L’archive doit répondre en un regard à trois questions. De qui cet héritier tient-il sa silhouette ? Quel choix a changé sa manière de jouer ? Qu’a-t-il accompli ? Un futur système qui occulte une de ces réponses doit être simplifié.

<a id="monde"></a>

## 2. Le Berceau et la lignée unique

**En jeu.** Le Berceau Zéro assemble les héritages. Les Fractures relient les ruines des premiers prototypes, un écosystème de formes rejetées et la Couronne de l’Unique. Le Progéniteur y attend un héritier qu’il n’a pas su prévoir. Les douze Origines portent chacune un fragment d’un monde menacé ou disparu.

### Pourquoi le Progéniteur craint-il les perdants ?

**Proposition de récit.** Au moment de la **Rupture des Origines**, chaque monde a confié au Berceau un geste qu’il refusait de perdre. Bront a déposé la manière de retenir une voûte, Echo le souffle qui traverse un brouilleur, Fang l’odeur de l’air avant qu’il ne se déchire. Le Progéniteur avait pour tâche d’identifier la forme capable de les accomplir tous. Chaque nouvel essai a chassé le précédent de la mémoire active du Berceau.

Une chambre a résisté à l’effacement. Un automate y a enregistré le nom du premier perdant en même temps que le résultat du duel. À la génération suivante, l’enfant de ce perdant a appris à se baisser à l’endroit exact où son parent était tombé. Le Progéniteur a qualifié ce geste d’erreur de copie. Il a fait verrouiller la Nurserie.

Le joueur tient aujourd’hui les archives de cette chambre. Les deux parents transmettent des empreintes. L’éducation leur donne un sens. L’Essence est la capacité du Berceau à préserver ce qu’il a observé. La Légende est une réussite que la Couronne a été forcée de reconnaître. Toutes les Origines peuvent transmettre leur empreinte, y compris les androïdes et les formes sans corps fixe.

**Proposition de ton.** Les interfaces du Berceau sont sèches, parfois absurdes. Les personnages parlent concrètement de ce qu’ils ont vu. Une réplique doit pouvoir s’interrompre dès que quelqu’un attaque. Aucun récit ne doit retenir le joueur dans un écran de défaite.

| Moment | Texte proposé | Fonction |
|---|---|---|
| Première double Origine | « Deux fois le même nom. Très bien. Nous garderons les deux signatures. » | Confirmer qu’une spécialisation est voulue. |
| Première défaite | « Tu es tombé ici. J’ai retenu l’endroit. » | Inviter à ouvrir la fiche du parent. |
| Premier descendant | « Je reconnais ces mains. Où as-tu appris ce geste ? » | Amener le joueur à comparer les deux générations. |
| Dernière vague | Le Progéniteur dit « J’ai gardé le meilleur de chacun. Pourquoi vous en reste-t-il ? » | Rendre compréhensible la peur du boss avant son premier tir. |

<a id="origines"></a>

## 3. Douze Origines et leurs dettes

**En jeu** pour les noms, signes visuels et gestes. **Proposition** pour les dettes personnelles de la dernière colonne. Chaque dette peut devenir une scène courte ou un objectif facultatif. Le joueur doit pouvoir reconnaître l’Origine même si sa palette est mélangée à celle d’un autre parent.

| Origine | Signe à transmettre | Geste réellement joué | Dette personnelle à écrire |
|---|---|---|---|
| **Pyra** · Feu | Crête en flammes, plastron des Forges Rouges | Éruption de l’arène lance sept traits explosifs en éventail. | Retrouver la personne qui a sonné la fin de son dernier duel avant le coup fatal. |
| **Nyx** · Ombre | Cheveux longs, deux cornes, ailes de voile | Pas du néant traverse une ligne de cibles sur une distance maximale de 220 unités. | Rendre le seul souvenir volé qui lui ait appris son propre nom. |
| **Bront** · Pierre | Tête de basalte, unique corne, larges épaules | Faille sismique frappe, repousse et étourdit au contact du groupe. | Décider s’il relèvera les murs de sa cité quand les réfugiés réclament un pont. |
| **Volt-9** · Foudre | Visière, antennes, propulseurs | Arc conducteur relie jusqu’à sept cibles à puissance normale. Sans cible, cinq tirs partent en éventail. | Répondre aux huit appels des prototypes précédents sans relancer leur programme. |
| **Glacia** · Glace | Couronne de cristaux, ailes de glace | Prison de givre ralentit autour du porteur et disperse seize éclats. | Choisir le premier cristal à ouvrir avant que le froid ne manque. |
| **Verdance** · Nature | Ramure, ailes de pétales, queue de liane | Jardin vorace immobilise le groupe et soigne selon le Contrôle. | Décider si sa dernière graine peut prendre racine dans les Déchets génétiques. |
| **Abyss** · Abysses | Tête pélagique, nageoires, tentacules | Marée de pression projette neuf masses d’eau qui repoussent et traversent. | Garder une forme suffisamment longtemps pour être reconnu par quelqu’un. |
| **Echo** · Son | Chevelure ondée, haut-parleurs dorsaux | Refrain de rupture détruit les projectiles hostiles proches et repousse les corps. | Rendre une voix aux habitants dont les annonces officielles ont usurpé le timbre. |
| **Vesper** · Esprit | Crâne, brume, pans spectraux | Procession des absents envoie sept âmes guidées qui rendent de la vie à l’impact. | Obtenir le consentement du premier souvenir qui souhaite enfin disparaître. |
| **Aion** · Temps | Masque, rubans, deux cadrans | Seconde suspendue ralentit notamment les déplacements et les projectiles adverses. | Retrouver le témoin de la minute dont il est le seul à se souvenir. |
| **Fang** · Fauve | Crinière et queue de bête | Bond du prédateur franchit jusqu’à 235 unités puis frappe et fait saigner. | Comprendre pourquoi sa meute a cessé de fuir une Fracture toute proche. |
| **Mantis-9** · Bio-mécanique | Yeux de mante, ailes fines, dard | Essaim corrosif lance neuf lames toxiques perforantes. | Permettre à la ruche de quitter l’usine sans emporter son ordre de guerre. |

### Des scènes entre deux voix

**Proposition.** Chaque scène ci-dessous peut tenir sur la carte de révélation, avec un bouton pour la relire dans les archives. Le parent A pose la question, le parent B répond. Il faudra écrire et vérifier l’ordre inverse séparément.

- **Bront × Echo.** Il pose l’oreille contre une colonne. « Tu l’entends céder ? » Elle baisse ses haut-parleurs. « Non. Quelqu’un frappe de l’autre côté. » La scène prépare les anneaux de Lithophone.
- **Verdance × Mantis-9.** Elle ouvre la main. « Je n’ai qu’une graine. » La ruche répond par mille voix. « Alors nous serons son sol. » Une pousse dans la carapace doit rester visible à la génération suivante.
- **Glacia × Pyra.** « Si tu la fais fondre, cette ville ne tiendra plus. » Pyra écarte la flamme. « Alors dis-moi où commence la porte. » La vapeur dessine un passage dans le givre.
- **Aion × Vesper.** « Combien de secondes rendrais-tu aux morts ? » Vesper répond « Une seule. Qu’ils aient le temps de dire non. » L’enfant apprend à interrompre une répétition.

<a id="forge"></a>

## 4. Le fonctionnement de la forge

### Hériter de deux parents

**En jeu.** Les douze Origines fournissent 78 paires sans ordre, doubles comprises. Il y a 144 sélections ordonnées. L’ordre intervient dans la graine, les boutons des pouvoirs et l’enchaînement de la fusion. Deux parents identiques donnent un point supplémentaire dans leur meilleure caractéristique. Deux individus différents ayant le même élément peuvent eux aussi former une lignée élémentaire absolue.

Chaque héritier reçoit une génération supérieure de un à celle du parent le plus avancé. Pour chaque caractéristique, le générateur arrondit la moyenne des parents et applique une variation de −1 ou +1 dans 28 % des tirages. Il ajoute les influences du mentor, de la discipline, de l’événement, du doublon éventuel, de la mutation et des Légendes. La valeur finale reste entre 2 et 13.

| Caractéristique | Traduction à l’entrée en mission, avant Héritage du Berceau |
|---|---|
| Vitalité | 72 PV de base, plus 11 par point et 2 par génération. Chaque point réduit aussi les dégâts subis de 1,8 %, dans la limite de 24 %. |
| Puissance | Dégâts de base égaux à 6,5 plus 2,15 par point. |
| Vitesse | 155 unités par seconde, plus 9 par point. L’intervalle entre deux tirs baisse de 0,012 s par point à partir de 0,38 s, avec un plancher initial de 0,16 s. |
| Contrôle | 0,4 point de pourcentage de chance critique par point, en plus de la base de 4,5 % et des bonus. Le soin de Nature gagne 1,3 PV par point. |

Une Légende parmi les parents accorde +1 en Contrôle. Deux Légendes ajoutent aussi +1 en Puissance. Un héritier qui reçoit la rareté « Héritage légendaire » doit encore gagner sa propre mission pour être lui-même une Légende. L’apparence combine corps, tête, cheveux, cornes, ailes, queue, armure, aura et trois couleurs. La fiche conserve une faiblesse de l’un des parents. Plusieurs faiblesses restent descriptives dans la référence.

### Quarante-huit parcours d’éducation

**En jeu.** Trois mentors, quatre disciplines et quatre événements produisent 48 chemins de choix. Certaines configurations convergent vers les mêmes valeurs. L’élément principal décide du tir de base. La graine accepte jusqu’à douze caractères parmi les lettres latines majuscules, les chiffres, le tiret et le trait de soulignement. La graine seule ne suffit pas à reproduire un enfant. Il faut conserver l’ordre, les identités et l’état des parents ainsi que les trois choix.

| Choix | Effet de référence |
|---|---|
| Parent A ou parent B | Imposer son élément principal et gagner +1 sur chacune de ses deux caractéristiques les plus élevées. |
| Berceau Zéro | Tirer l’élément principal parmi les deux parents et ajouter 2 en Contrôle. |
| Doctrine du Champion | +2 Puissance, +1 Vitalité. |
| École des Fractures | +2 Contrôle et 3 secondes de moins sur la recharge de base de la fusion. |
| Académie du Berceau | +1 aux quatre caractéristiques et vitesse des projectiles multipliée par 1,18. |
| Rue des Mille Sorties | +2 Vitesse, esquive rechargée 0,35 seconde plus tôt et +8 points de chance critique. |
| Le Sauvetage impossible · Altruiste | +1 Vitalité et soins multipliés par 1,35. |
| La Trahison fondatrice · Méfiant | +1 Puissance, +1 Contrôle, +10 points de chance critique et soins multipliés par 0,85. |
| Les Années d’exil · Endurant | +2 Vitalité. La résistance de 35 % réduit le soin que la Sangsue tire de sa victime. Les dégâts reçus restent inchangés. |
| La Victoire trop précoce · Ambitieux | +2 Puissance et fenêtre de combo multipliée par 1,7. |

### Six anomalies

**En jeu.** La chance de mutation commence à 7,5 %. Elle progresse de 1,8 point par génération après la première, avec un gain plafonné à 11 points. La Trahison ajoute 2,5 points et la présence d’au moins un parent mutant 3,5 points. Le maximum théorique est donc 24,5 %. Les poids ci-dessous s’appliquent après un tirage de mutation réussi.

| Mutation | Poids | Effet propre |
|---|---|---|
| Troisième brin | 1 | +1 Contrôle. Un troisième élément, distinct des deux autres, se manifeste pendant la fusion. |
| Gène colossal | 0,8 | +2 Vitalité, +1 Puissance, −1 Vitesse. Corps massif et rayon de collision augmenté de 25 %. |
| Peau phasique | 0,9 | +1 Vitesse et Contrôle. Une attaque reçue peut être ignorée avec une probabilité de 12 %. |
| Cœur jumeau | 0,7 | +1 Puissance. Chaque pouvoir parental a 18 % de chances de se répéter 0,55 seconde plus tard avec un facteur de puissance de 0,65. |
| Couronne instable | 0,75 | +2 Puissance, −1 Contrôle. Facteur de fusion de 1,5 pour l’impact et les deux pouvoirs, recharge allongée de 4 secondes. |
| Retour ancestral | 0,55 | +1 aux quatre caractéristiques. La version de référence ne va pas chercher un grand-parent dans les archives. |

### Un arbre reproductible en deux générations

**Vérifié avec le générateur de référence.** Ces résultats viennent de deux appels à `LF.fusion.generateChild`. Le second utilise un statut de Légende simulé pour le premier parent. Cette vérification couvre la génération de fiches, pas une victoire en arène.

1. Associer **Pyra en A** et **Nyx en B**. Choisir Pyra comme mentor, Rue des Mille Sorties, La Trahison fondatrice et la graine `NIGHTMARE`. L’enfant **Ignnoctyn** appartient à Braise du Voile. Ses valeurs dans l’ordre Vitalité, Puissance, Vitesse et Contrôle sont **8 / 10 / 10 / 9**. Son troisième brin est Fauve. Il tient de Pyra sa crête de flammes et de Nyx ses ailes de voile.
2. Prendre **Ignnoctyn devenu Légende en A** et **Glacia en B**. Choisir Berceau Zéro, École des Fractures, Le Sauvetage impossible et `MEMOIRE`. **Branivon**, de la lignée Cendre Polaire, possède **9 / 9 / 8 / 13**. Il garde les flammes et reçoit les ailes de glace. Son tir principal est Glace. Il porte un héritage légendaire avant d’avoir remporté sa première mission.

**Proposition.** Faire de ces deux cartes une visite guidée facultative de l’arbre. En survolant les flammes de Branivon ou en touchant leur légende, on remonte jusqu’à Pyra en passant par Ignnoctyn. L’exemple doit être consultable sans injecter de fausse victoire dans la sauvegarde.

<a id="synergies"></a>

## 5. Les 78 familles de fusion

**En jeu.** Douze familles absolues associent deux fois le même élément. Quarante-quatre paires mixtes obtiennent un titre et un nom de confluence générés. Les vingt-deux autres paires mixtes ont des noms, titres et descriptions écrits individuellement. Les 78 familles partagent une activation commune. Trois des 22 paires nommées y ajoutent un comportement distinct en 1.2.0.

Au déclenchement, l’héritier bénéficie de 1,25 seconde d’invulnérabilité, frappe dans un rayon de 360 unités et déclenche son pouvoir A. Le pouvoir B suit après 0,22 seconde, le troisième élément éventuel après 0,48 seconde. L’aura dure 5,5 secondes. La recharge de base de la fusion est de 23 secondes avant les modificateurs. La fiche de révélation décrit le comportement actif. Les textes de conception des autres familles restent dans le catalogue. Le facteur de l’impact initial passe de 4,1 à 3,2 sur les trois familles suivantes pour réserver une part de la puissance à leur effet propre.

| Fusion jouable | Quand la lancer | Effet mesurable |
|---|---|---|
| Pyra × Nyx · Braise du Voile | Viser derrière un groupe avant de traverser sa ligne. | La porte rapproche de 75 % les adversaires ordinaires à moins de 180 unités du point visé. Après 0,65 s, la zone brûle et repousse. Les boss échappent à l’attraction. |
| Bront × Echo · Lithophone | Anticiper une salve et sortir de la zone. | Le deuxième anneau à 0,45 s dissipe les tirs dans un rayon de 340. Le troisième à 0,9 s frappe jusqu’à 390 et étourdit pendant 1,55 s avant résistance. Le centre reste fixe. |
| Glacia × Verdance · Hiver Vivant | Couvrir un ramassage d’orbes sous le feu. | Trois bourgeons protègent pendant 5,5 s ou jusqu’à épuisement. Chaque interception lance une épine de glace vers l’émetteur vivant ou une cible proche. |

Les trois effets acceptent les deux ordres parentaux. Les délais de déplacement et de lancement des pouvoirs A et B gardent leur ordre. Le codex indique ces trois fusions par une étoile.

### Donner un geste distinct à chaque synergie écrite

**Proposition.** Les noms et les couples viennent de `LF.SYNERGIES`. Les deux dernières colonnes présentent les intentions de conception des 22 paires. Pour les trois premières réalisations, le tableau précédent fait foi. Les autres 19 restent à produire. Remplacer une partie du budget de dégâts commun par l’effet propre de la paire avant de comparer sa puissance. Ne jamais retirer l’esquive au joueur durant ces effets.

| Parents de départ | Lignée | Comportement distinct à essayer | Limite ou lecture à respecter |
|---|---|---|---|
| Pyra × Nyx | Braise du Voile | Une porte attire les ennemis brûlés vers le point de départ du Pas, puis expulse leurs braises vers la sortie. | Montrer les deux bords avant l’aspiration. Les boss résistent à l’attraction. |
| Pyra × Glacia | Cendre Polaire | Le premier ennemi à la fois brûlé et ralenti libère un front de vapeur qui brise les tirs. | Un seul front par cible. Le centre de l’écran reste transparent. |
| Pyra × Abyss | Marée Magmatique | La crête de la vague dépose trois geysers qui jaillissent dans l’ordre de traversée. | Marquer au sol les trois points sans fermer un couloir entier. |
| Pyra × Verdance | Floraison Cendrée | Les racines consument la brûlure pour rendre un soin partagé entre les cibles liées. | Plafonner le soin par activation pour éviter une guérison totale sur les essaims. |
| Volt-9 × Pyra | Plasma Royal | Une couronne de charges tourne autour du porteur. Chaque arc allume la suivante. | La couronne doit montrer combien de charges restent. |
| Pyra × Aion | Dernière Étincelle | Une marque mémorise le premier impact et le rejoue au même endroit après deux secondes. | Afficher un cadran sur le sol. Les explosions secondaires ne posent aucune marque. |
| Volt-9 × Nyx | Éclair Noir | La trajectoire du Pas relie les ennemis traversés dans une chaîne électrique. | Un seul déplacement contrôlé, même si plusieurs ennemis reçoivent l’arc. |
| Nyx × Vesper | Veillée Sombre | Deux ombres reprennent les derniers tirs de base depuis la position de départ. | Dissoudre les ombres après une volée. Aucun vol de vie récursif. |
| Nyx × Aion | Minuit Inversé | Pendant une seconde, le passage à travers les ennemis prépare un impact cumulé. | Montrer les cibles touchées et garantir une sortie hors du danger signalé. |
| Bront × Volt-9 | Magnétar | Un noyau de basalte absorbe les projectiles voisins et charge un dernier arc. | Limiter la réserve de tirs absorbés. Ne jamais attirer un tir vers l’héritier. |
| Bront × Verdance | Monde-Racine | Deux talus vivants interceptent les tirs et rendent de la vie à leur rupture. | Les talus laissent passer l’héritier et disparaissent avant la prochaine vague. |
| Bront × Echo | Lithophone | Trois anneaux sismiques se succèdent. Le deuxième efface les tirs et le dernier étourdit. | Compter les pulsations par cercles et par sons, sans exiger d’entendre. |
| Volt-9 × Echo | Amplificateur | Chaque impulsion marque les ennemis que l’arc suivant va relier. | Limiter à une liaison par paire de cibles et par impulsion. |
| Volt-9 × Aion | Overclock | L’héritier tire plus vite pendant le ralentissement du monde. | Le rythme de l’interface et la sensibilité du joystick restent inchangés. |
| Glacia × Verdance | Hiver Vivant | Des bourgeons de glace absorbent un trait puis libèrent des épines en direction du tireur. | Leur silhouette creuse les distingue des ennemis. |
| Glacia × Echo | Verre Chantant | Les impacts laissent trois cristaux. L’onde les fait éclater simultanément. | Dessiner une ligne de résonance claire avant la rupture. |
| Mantis-9 × Verdance | Évolution Sauvage | Les ennemis empoisonnés libèrent des spores qui cherchent une nouvelle cible ou reviennent soigner. | Une seule transmission autorisée par spore. |
| Echo × Abyss | Sirène de Choc | La pression resserre la vague à chaque projectile dissipé et renforce son centre. | Préserver la largeur minimale indiquée à l’activation. |
| Aion × Abyss | Marée des Âges | Après le reflux, les ennemis ordinaires et tirs reviennent à leur position enregistrée. | Signaler les positions fantômes et interdire toute réapparition sur le joueur. |
| Vesper × Aion | Ancêtre Futur | Deux versions du porteur rejouent un tir depuis ses positions des secondes précédentes. | Si l’historique manque à la reprise, utiliser deux positions latérales sûres. |
| Fang × Mantis-9 | Apex-9 | Le bond ouvre une mue. Les déplacements suivants laissent des lames empoisonnées. | Conserver la maîtrise du déplacement et un rayon de collision constant. |
| Fang × Echo | Hurlement Royal | Le cri marque les proies. Un deuxième appui bondit sur la proie visée. | Sans second appui, le marquage se dissipe en onde défensive. |

**Comparaison conseillée.** Braise du Voile, Lithophone et Hiver Vivant couvrent déplacement, contrôle des tirs et protection. Pour chaque famille, faire essayer les deux ordres parentaux, un boss, un groupe dense et une arène vide. Un joueur doit pouvoir expliquer la différence avec les pouvoirs A et B lancés séparément. Si seule la couleur change à ses yeux, retravailler le geste.

**Proposition pour les autres familles.** Les doubles utilisent un premier lancement pour marquer, un second pour amplifier. Par exemple, deux Glace créent une zone sûre en brisant les projectiles ralentis. Les paires mixtes génériques utilisent un verbe par élément. Avec Ombre puis Nature, le déplacement sème des racines sur son trajet. Avec Nature puis Ombre, la première racine sert de point de départ à une seconde ligne d’impact. Conserver la même clé de collection dans les deux ordres.

<a id="fractures"></a>

## 6. Les douze vagues des Fractures

**En jeu.** L’attaque principale se maintient au clic gauche ou avec J. Les touches de déplacement prennent en charge ZQSD, WASD et les flèches. Les pouvoirs A et B utilisent les touches 1 et 2, avec des recharges de base de 6,2 et 7,1 secondes. R lance la fusion. L’esquive avec Espace déplace le personnage pendant 0,18 seconde et procure environ 0,30 seconde de protection. Échap ouvre la pause. Sur écran tactile, le stick déplace le héros et les actions peuvent viser la cible la plus proche.

### Bestiaire

| Menace | PV de base | Pression sur le joueur | Réponse à enseigner |
|---|---:|---|---|
| Rejet rampant | 28 | Suit le porteur au contact. | Se déplacer latéralement et guider le groupe dans un même axe. |
| Cellule balistique | 46 | Maintient ses distances et tire en se décalant. | Couper la trajectoire après le tir ou dissiper le projectile. |
| Masse stérile | 105 | Avance lentement et punit le contact. | L’enraciner avant de traverser le groupe. |
| Clone instable | 58 | Libère deux petits Rejets à sa mort dans sa forme ordinaire. | Garder une attaque de zone pour l’après-impact. |
| Sangsue mémorielle | 52 | Son tir guidé rend deux fois les PV réellement perdus, avant résistance au drain. Une esquive ou un bouclier empêche le soin. | Écarter le tir avant de revenir sur le tireur. |

### Répartition des rencontres

**En jeu** pour les effectifs initiaux. Les divisions et invocations s’ajoutent au décompte. Les ennemis ordinaires sont tirés au hasard. **Direction** pour les apprentissages visés, qui ne garantissent pas la présence d’un type précis à chaque partie.

| Vague | Lieu | Entrées programmées | Ce que le joueur devrait apprendre |
|---:|---|---:|---|
| 1 | Nurserie brisée | 6 | Tenir le tir en mouvement et identifier un orbe d’expérience. |
| 2 | Nurserie brisée | 8 | Passer entre deux trajectoires et tenter un premier pouvoir parental. |
| 3 | Nurserie brisée | 10 | Tenir la distance face aux adversaires les plus lourds. |
| 4 | Nurserie brisée | Gardien Null + 2 | Garder l’esquive disponible pour franchir un anneau. |
| 5 | Déchets génétiques | 15 | Prévoir où le groupe se divisera avant de lancer sa fusion. |
| 6 | Déchets génétiques | 17 | Choisir entre ramasser l’expérience et conserver un espace de repli. |
| 7 | Déchets génétiques | 19 | Identifier un projectile poursuivant et éliminer son émetteur. |
| 8 | Déchets génétiques | Gueule Composite + 4 | Séparer le corps principal de ses petits. |
| 9 | Couronne de l’Unique | 24 | Alterner A et B pour garder une sortie. |
| 10 | Couronne de l’Unique | 26 | Tirer profit des traversées, des chaînes électriques et des explosions. |
| 11 | Couronne de l’Unique | 28 | Interrompre volontairement un combo si la poursuite met les PV en péril. |
| 12 | Couronne de l’Unique | Progéniteur + 6 | Lire la nouvelle position du boss et terminer les renforts survivants. |

Les neuf vagues ordinaires totalisent 153 entrées. Les trois boss et leurs douze accompagnateurs portent le minimum programmé à **168** avant les divisions et les renforts. Une vague ne se termine que lorsque sa file est vide et qu’aucun ennemi vivant ne reste. Après chaque vague ordinaire, l’héritier récupère jusqu’à 6,5 % de ses PV maximaux. Le passage au royaume suivant accorde une adaptation et jusqu’à 22 % de soin de base.

### Trois boss, trois lectures de l’héritage

**Gardien Null · ce que le Berceau veut oublier.** Dans la Nurserie, le Gardien patrouille près du haut de l’arène. Il lance quatorze projectiles en cercle toutes les 2,25 secondes après sa première attaque. Le joueur peut reculer pour agrandir les intervalles ou effacer une partie de l’anneau avec Echo. Sa base de santé est de 920 PV.

**Proposition.** À mi-vie, une capsule ouverte coupe deux rayons. Le joueur peut utiliser cette brèche ou prendre le risque de rester devant le Gardien. Quatorze crans s’allument puis deux s’éteignent avant le tir. Ce sont les deux premiers noms préservés dans les archives.

**Gueule Composite · ce que le Berceau a rejeté.** La Gueule suit l’héritier, frappe autour d’elle dans un rayon de 150 unités et invoque trois petites créatures. L’attaque de zone revient toutes les 2,45 secondes, l’invocation toutes les 5,8 secondes après la première. Sa base de santé est de 1 450 PV.

**Proposition.** Ouvrir trois mandibules 0,8 seconde avant l’impact et tracer le rayon exact sur le sol. Après l’invocation, la Gueule laisse une empreinte de pas des formes qu’elle abrite. Verdance peut y reconnaître une feuille de son monde disparu.

**Progéniteur · ce que la Couronne refuse de partager.** Le boss final se décale en orbite, tire trois salves de cinq traits dirigés, se téléporte et invoque une Sangsue et deux Cellules. Ses traits reprennent la couleur de l’élément principal du joueur. Sa base de santé est de 2 250 PV.

**Proposition.** Donner à tous ses tirs un bord sombre et une pointe tranchée. Un reflet au sol avertit de son arrivée. À un tiers de vie, il copie le dernier pouvoir parental utilisé. Le signal de copie montre le symbole A ou B. Le joueur peut préparer volontairement le sort qu’il préfère affronter.

**Équilibrage de référence.** Les PV de base des boss sont multipliés par `1 + 0,035 × génération`. Les boss reçoivent 88 % des dégâts calculés et la durée des altérations est réduite à 55 %. Leurs PV continuent d’augmenter quand les caractéristiques de naissance atteignent 13. Comparer les temps d’élimination en G1, G4 et G10 avant d’accélérer cette progression.

<a id="progression"></a>

## 7. Progression et économie

### Une mission

**En jeu.** L’élimination rapporte directement de l’expérience. L’orbe laissé au sol en vaut 45 % supplémentaires et disparaît au bout de 12 secondes s’il reste sur place. Le passage au niveau 2 demande 56 XP. Ensuite, le prochain seuil vaut `58 + 39 × niveau atteint`. Chaque niveau donne 8 PV maximaux, jusqu’à 18 PV de soin et multiplie les dégâts de base par 1,045. Chaque niveau pair ouvre un choix entre trois cartes, comme les deux passages de royaume.

| Plan de jeu | Améliorations de mission à rapprocher | Contrepartie tactique |
|---|---|---|
| Traverser le groupe | Division cellulaire, Munitions fantômes, Mort explosive | La dispersion réduit le nombre de touches sur une cible éloignée. |
| Chasser les tireurs | Fibres véloces, Nerfs accélérés, Instinct létal | Sortir du groupe peut éloigner des orbes. |
| Résister au contact | Double membrane, Peau de Fracture, Aura agressive | Le bouclier met 14 secondes à revenir après un coup absorbé. |
| Prolonger la pression | Sève ancestrale, Dîme vitale, Sang magnétique | Dépendre du soin expose aux rafales rapprochées. |
| Enchaîner les gestes | Gène dominant, Synapses croisées, Berceau intérieur | Lancer les deux pouvoirs à la fois peut laisser le joueur sans réponse. |

Le combo dure initialement 2,55 secondes après chaque élimination. Tous les huit ennemis enchaînés, le multiplicateur de score gagne 0,25. Ce multiplicateur concerne le score. La récompense permanente suit une autre formule.

### Une dynastie

**En jeu.** La campagne attribue de l’Essence à la fin de la mission. La base vaut 24 pour une défaite et 150 pour une victoire. Ajouter 1,4 par élimination, 28 par royaume déjà traversé et 8 par génération. Multiplier le tout par `1 + 0,05 × rang de Résonance` puis arrondir à l’entier le plus proche.

- **Défaite G1**, dix éliminations dans la Nurserie et aucun rang de Résonance. Le joueur reçoit **46** et peut conserver cet héritier.
- **Victoire G1**, 180 éliminations, deux royaumes traversés et aucun rang de Résonance. Le joueur reçoit **466**. Avec cinq rangs de Résonance, le même bilan vaudrait **583**.

| Héritage | Coûts successifs en Essence | Total | Effet au rang 5 |
|---|---|---:|---|
| Patrimoine endurant | 70, 140, 210, 280, 350 | 1 050 | +20 % de PV maximaux de départ |
| Noyau dominant | 85, 170, 255, 340, 425 | 1 275 | +15 % aux dégâts de départ |
| Résonance dynastique | 100, 200, 300, 400, 500 | 1 500 | +25 % d’Essence |
| **Ensemble** | **15 achats** | **3 825** | Les rangs sont communs aux descendants. |

**Proposition.** Après le dernier rang, consacrer l’Essence à des variations de présentation des archives, par exemple un sceau de branche ou un écrin pour une carte. Préserver la viabilité d’une dynastie neuve. Pour savoir si l’économie fonctionne, relever le premier achat, le nombre de missions avant la première victoire et le solde au rang maximal. Distinguer les joueurs qui explorent les Origines de ceux qui enchaînent immédiatement les générations.

<a id="chroniques"></a>

## 8. Chroniques de la Rupture

**Proposition.** Le premier arc ajoute trois décisions à la campagne existante. Chaque scène tient dans une fenêtre de fin de royaume ou de résultat. Elle peut être passée et reste consultable depuis la fiche. Une défaite conserve les chapitres déjà conclus. Une nouvelle génération débloque la réponse de l’enfant à la décision du parent.

| Chapitre | Déclencheur envisagé | Dilemme | Conséquence visible plus tard |
|---|---|---|---|
| Les noms sous le verre | Vaincre Gardien Null pour la première fois avec cette branche. | Graver les noms des prototypes sur son armure ou les laisser dans les capsules. | Le descendant lit la gravure sur sa manche ou retrouve une capsule allumée lors de son retour. |
| Le terrain des oubliés | Franchir les Déchets génétiques avec un parent déjà archivé. | Offrir la mémoire d’une victoire à la Gueule ou lui apprendre le geste d’une défaite. | La prochaine invocation porte un sceau de Légende ou reproduit une esquive du parent. Aucune statistique historique n’est retirée. |
| La place de l’Unique | Remporter une première victoire face au Progéniteur. | Conserver la couronne pour une branche ou la briser et partager les éclats. | La forge prend la forme d’un trône fissuré ou de plusieurs pupitres. Toutes les Origines restent disponibles. |

### Une mémoire qui agit sans enfermer le joueur

**Proposition.** Commencer par une seule trace par parent. La trace enregistre le royaume, le geste et la conséquence. Une fiche dit par exemple « À la Nurserie, Ignnoctyn a traversé l’anneau de Null pour gagner le dernier orbe. » Seuls des faits réellement détectés peuvent produire une telle phrase. Si la partie précède l’ajout de ces données, montrer le dernier résultat connu.

Au premier choix de niveau pair, le descendant peut sélectionner un souvenir à la place de l’une des trois cartes. Le souvenir remplace une amélioration de puissance comparable et ne se cumule pas avec elle. Le laboratoire doit permettre de comparer les deux options.

| Trace du parent | Souvenir proposé | Garde-fou |
|---|---|---|
| Défaite contre Null après avoir franchi un anneau | **Sous le verre** réduit la recharge de la prochaine esquive après avoir traversé une salve. | Une seule réduction par salve, aucun déclenchement dans une arène vide. |
| Victoire contre la Gueule avec moins d’un quart des PV | **Dernier souffle** libère une onde de recul au passage sous le quart des PV. | Une seule fois par vague, même si les soins franchissent le seuil plusieurs fois. |
| Défaite à la Couronne après une fusion | **Main tendue** fait apparaître un écho du pouvoir B à la première fusion du descendant. | Une fois par mission, sans activer Cœur jumeau en cascade. |

**Proposition pour les branches croisées.** Lorsque deux parents portent la même trace, le descendant choisit le souvenir de l’un et conserve la variante visuelle de l’autre. Si un ancêtre a été supprimé ou provient d’un code sans historique, la filiation reste lisible par son nom. Aucune invention rétroactive des exploits manquants.

### Après la première victoire

**Proposition.** Ouvrir les **Archives inversées**, une variante facultative en trois rencontres. Le joueur part d’une copie de sa Légende et traverse les royaumes en sens inverse. À la Couronne, il affronte une imitation qui connaît son pouvoir le plus utilisé. Dans les Déchets, il protège un Clone jusqu’à sa division. Dans la Nurserie, il transmet un seul de ses gestes à un prototype sans nom. Le bilan montre quel descendant a repris ce geste. La récompense est une illustration de branche et un épilogue. La Légende d’origine reste intacte.

<a id="art"></a>

## 9. Direction artistique et sonore

**Direction.** Garder du comic book les masses d’encre et les impacts très courts, du jouet les articulations et les matières distinctes, de l’animation les attitudes lisibles en silhouette. À la sélection, la pose exprime le tempérament. À la révélation, la composition laisse comparer deux héritages. Dans l’arène, le sens de déplacement, la menace et le rayon de collision passent avant les détails du portrait.

| Monde | Matière et lumière | Texture à privilégier | Forme interdite au milieu du terrain |
|---|---|---|---|
| Berceau Zéro | Verre fumé, anneaux violets, liserés menthe | Inscriptions interrompues qui se complètent quand les deux empreintes se rejoignent. | Une troisième silhouette assez nette pour être prise pour un parent supplémentaire. |
| Nurserie brisée | Émail froid, acrylique rayé, accent `#50e5dc` | Joints hexagonaux, marques de transport des capsules et étiquettes arrachées. | Des points cyan de la taille des tirs de Null. |
| Déchets génétiques | Chitine mate, mousse humide, accent `#b5ef57` | Nervures, pores, plaques de croissance autour d’une couture industrielle. | Des pustules vertes semblables aux orbes de soin. |
| Couronne de l’Unique | Laque pourpre, métal poli, accent `#ff668a` | Frises de profils identiques dont un seul regarde dans l’autre sens. | Des fentes roses qui imitent une zone de danger active. |

### Ce qu’une planche de sprites doit démontrer

**En jeu en 1.2.0.** Les portraits des douze Origines servent à comparer les parents. Sur l’héritier, le casque vient de l’élément dominant et l’armure de l’élément secondaire. Les doubles peuvent reprendre un élément secondaire du parent. Les ailes, queues et auras entourent le personnage sur la fiche. Le masque et l’armure priment sur les détails procéduraux de cheveux et de cornes, conservés dans le génome et le rendu de secours. Les gardiens ont chacun quatre poses. Un cercle anticipe leur attaque pendant les 0,9 dernières secondes du compteur. Pour la Gueule, il délimite aussi la zone de frappe. Le joueur reconnaît un tir hostile à sa pointe. Deux illustrations distinctes montrent la couronne brisée et la pousse des archives.

**Critères de production.** Distinguer une illustration de référence, un fichier réellement utilisé à l’écran et une animation terminée. Tenir un inventaire de ces états dans le [bilan](PROGRESSION.md). Un même dessin affiché dans deux menus ne compte qu’une fois.

1. **Origines.** Pour chacune des douze, montrer une pose lisible sur une carte, le signe principal transmis et une déclinaison en petite vignette. Lors du contrôle en niveaux de gris, la silhouette doit suffire à reconnaître le personnage.
2. **Héritiers.** Séparer les parties modifiables de l’apparence. Vérifier les extrêmes, notamment la tête de Bront sous les antennes de Mantis-9, les cadrans d’Aion avec la crinière de Fang et une lignée sans ailes. Le contour ne doit pas dépendre de la couleur héritée.
3. **Ennemis.** Opposer les pattes orientées vers l’avant du Rejet, le poids de la Masse, le canon de la Cellule, la couture du Clone et le crochet de la Sangsue. Tester chaque silhouette à sa taille réelle sur les trois sols.
4. **Boss.** Concevoir veille, anticipation, attaque, récupération et chute dans cet ordre. Une pose dangereuse doit rester identifiable sur une image fixe. Le passage au mode économique conserve le signal et retire d’abord les étincelles.
5. **Effets.** Donner au tir allié une traînée, au tir hostile une pointe et aux objets collectables une forme stable. Les impacts de feu et de poison ne doivent jamais masquer le cercle d’une frappe ennemie.
6. **Bilan.** Cadrer la victoire comme une carte à transmettre. En défaite, montrer le signe parental qui a survécu et le prochain choix possible. Au laboratoire, rappeler clairement qu’il s’agit d’un essai.

### Son et accessibilité

**En jeu.** Web Audio synthétise musique et effets. Les réglages exposent le son, les mouvements réduits, le contraste renforcé et la qualité des effets.

**Direction.** La Nurserie a un bruit de verrou sec, les Déchets un froissement humide et la Couronne un impact métallique vite étouffé. Le signal de danger doit traverser une rafale de tirs. Espacer les sons d’impact répétés avant de monter le volume. Une mutation mérite une signature brève qui laisse lire son nom. À la pause, éviter qu’une attaque imminente soit annoncée plusieurs fois.

| Information à transmettre | Équivalent sans son | Équivalent avec mouvements réduits |
|---|---|---|
| Esquive à nouveau disponible | Pictogramme plein et délai terminé | Contour fixe |
| Frappe lourde de la Gueule | Mâchoire ouverte, disque hachuré et bord franc | Disque stable avec décompte |
| Troisième élément | Glyphe distinct et nom écrit | Cartouche fixe à côté des deux parents |
| Vie basse | Valeur numérique et avertissement près des PV | Bordure continue, sans clignotement |

<a id="validation"></a>

## 10. Vérifier une dynastie de bout en bout

**En jeu.** Le stockage local conserve les archives, le brouillon de campagne et le dernier point de reprise enregistré. La reprise recommence la vague sécurisée avec les caractéristiques et améliorations mémorisées. Elle ne restitue pas la position exacte des adversaires au moment de la fermeture. Le code individuel `SOA1-` ne contient pas le journal des missions. L’export JSON de la dynastie est le moyen de transfert à privilégier entre deux navigateurs.

Le schéma 2 fixe des plafonds de 300 héritiers, 30 résultats par héritier et 4 000 000 d’octets pour une sauvegarde. Au plafond, le jeu empêche l’ajout d’un nouvel héritier et laisse la revanche disponible. Exporter une copie avant de retirer une fiche. Le quota réel du navigateur peut être inférieur. Un plafond constitue une limite technique, jamais une promesse de conservation illimitée.

**Critères de recette.** Ce tableau décrit le travail à vérifier. Les résultats effectivement obtenus appartiennent au [rapport de progression](PROGRESSION.md).

| Parcours | Manipulation | Condition de réussite |
|---|---|---|
| Premiers pas | Partir d’un profil vierge, choisir une paire, changer le mentor, recharger puis terminer la forge. | Le joueur retrouve ses décisions et comprend quel élément guidera son tir. |
| Reproductibilité | Vérifier les 78 paires, les deux ordres des paires mixtes et une sélection de graines avec mutations. | Même entrée et mêmes règles redonnent le même héritier hors date de création. Un aller-retour du code garde l’identité et les statistiques. |
| Ancien code | Importer une fiche d’une version précédente, puis un code tronqué et une valeur hors limites. | L’ancienne fiche valide reste utilisable. Les entrées rejetées ne remplacent rien. |
| Mission | Quitter en pleine vague après expiration du combo, puis après l’obtention d’un bouclier. | La vague annoncée redémarre avec les mêmes améliorations. Aucun gain du segment rejoué n’est compté deux fois. |
| Changement de royaume | Recharger avant et après le choix d’adaptation. | Le choix est proposé à nouveau si nécessaire. Aucune carte ne s’applique deux fois. |
| Défaite et transmission | Perdre, utiliser l’héritier comme parent, puis rejouer cette branche. | Un seul portrait par identité. L’Essence, les résultats et le meilleur score restent cohérents. |
| Victoire | Terminer les douze vagues avec une paire mixte et une spécialisation. | La dernière vague attend les renforts restants. Une nouvelle défaite ne retire pas le statut de Légende. |
| Laboratoire | Lancer une simulation avec une campagne suspendue, puis revenir à la campagne. | Même brouillon, même point de reprise, mêmes archives et même solde. |
| Sauvegarde en difficulté | Simuler un quota plein, un second onglet et un fichier d’une version future. | Ne jamais promettre une reprise après un échec d’écriture. Préserver une copie récupérable et expliquer la marche à suivre. |
| Écrans | Jouer au clavier, puis en portrait et paysage tactiles. Couper le son et réduire les mouvements. | Atteindre chaque commande, lire la prochaine attaque et choisir une amélioration sans recouvrement. |
| Distribution | Comparer la version autonome hors connexion et la version web après actualisation. | Même version des règles et mêmes fiches. Les anciens profils sont relisibles après mise à niveau. |

### Ordre de développement conseillé

1. **Fiabiliser la transmission.** Vérifier les parcours ci-dessus, afficher les écarts entre texte et effet réel, mesurer la lecture du combat sur petit écran. Écarter toute perte de progression avant de complexifier l’arbre.
2. **Équilibrer les trois premières fusions distinctes.** Comparer chaque paire à son enchaînement actuel. Relever les erreurs de visée, les dégâts et l’usage volontaire du nouveau geste contre les trois boss.
3. **Rendre les défaites mémorables.** Livrer une première chronique, un souvenir de Null et un descendant capable de l’utiliser. Vérifier la lisibilité d’une branche après suppression d’un ancêtre.
4. **Élargir selon les résultats.** Étendre les autres gestes et les rencontres inversées lorsque les trois premiers prototypes sont compris. Toute nouvelle Origine devra définir apparence, rôle, pouvoir, faiblesse, héritage, intersections avec les familles existantes et compatibilité des codes.

## Sources et continuité

- [Bible initiale du 13 décembre 2026](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/d35f830/docs/BIBLE_JEU.md) pour le concept du 22 août, la Rupture des Origines et les cinq piliers.
- [S1 — README et contrat du jeu](../README.md) et [S2 — provenance de l’archive utilisateur](../SOURCE_PROVENANCE.md).
- [Données du jeu](../src/data.js) et [générateur d’héritiers](../src/fusion.js) pour les noms, l’éducation et les tirages.
- [Arène](../src/arena.js) pour les valeurs de combat, les vagues et les récompenses. [Interface](../src/main.js) pour les écrans et le coût des achats.
- [Rendu](../src/render.js) et [son](../src/audio.js) pour les conventions techniques des personnages et des effets.
- [Schéma de validation](../src/validation.js), [stockage](../src/storage.js) et [tests de référence](../tests/core.test.mjs) pour les limites et la reprise.

