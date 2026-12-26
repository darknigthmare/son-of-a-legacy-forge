# Les Royaumes perdus

[Retour au jeu](../README.md) · [Bible](BIBLE_JEU.md) · [Progression](PROGRESSION.md)

## Après la Couronne

Chaque enfant rejeté a laissé un royaume de l’autre côté du verre. Le Progéniteur n’a pas effacé les lignées condamnées. Il a fait disparaître le chemin du retour. La Légende victorieuse peut désormais traverser trois nouvelles Fractures et décider du sort de ces enfants.

Depuis le menu, ouvre **Royaumes perdus**. Sélectionne une Légende dans ta dynastie, puis **Traverser le verre**. Une victoire dans la campagne initiale ou l’import d’un code de Légende permet d’ouvrir cette route. Les Archives inversées restent disponibles indépendamment.

La traversée comprend **12 vagues**, trois gardiens principaux et deux combats secrets facultatifs. Le choix du personnage conserve ses pouvoirs, ses parents et les rangs permanents de la dynastie. Les cartes de combat recommencent au niveau 1. Un descendant peut retrouver un souvenir au premier choix de niveau. Après les deux premiers gardiens principaux, une adaptation de royaume permet de renforcer le personnage.

| Route | Vagues | Gardien | Indice |
|---|---|---|---|
| Verger de verre | 1 à 4 | La Tisseuse | Les fils s’immobilisent avant la frappe. Passe entre deux lignes et tire sur l’armure ouverte. |
| Forges noyées | 5 à 8 | Le Léviathan | Quitte le couloir de charge. Prépare une deuxième esquive pour les deux éventails de tirs. |
| Observatoire d’ambre | 9 à 12 | L’Astrolabe | Passe entre les rayons. À mi-vie, surveille aussi l’anneau qui alterne entre deux rayons. |

![Fonds des trois royaumes](../assets/lost.webp)

## Les sceaux

Au Verger puis aux Forges, un losange entouré d’un cercle apparaît durant chacune des trois premières vagues locales. Reste à l’intérieur **0,85 s sans interruption** pour éveiller le sceau. Sortir annule la charge partielle. L’éveil dure jusqu’à la fin du royaume. Il suffit de réussir une seule fois dans chaque royaume. Au terme de la troisième vague locale, un sceau éveillé permet de choisir entre affronter le gardien secret et passer directement au gardien principal.

- **L’Orchidée** sème des fleurs explosives autour de ta position. Décale-toi après le ciblage. À sa chute, la **Graine de verre** donne 28 PV maximum et rend 28 PV.
- **Le Péager** attire ceux que son harpon blesse, puis tire en éventail. Une esquive au bon moment empêche la traction. Sa **Clef de cuivre** réduit de 20 % les multiplicateurs de recharge des pouvoirs et de la fusion et réinitialise ces trois recharges.

Ces reliques durent jusqu’à la fin de l’expédition. Leurs découvertes restent visibles sur la carte des royaumes. Les deux combats facultatifs s’ajoutent aux douze vagues ordinaires.

## Lire les gardiens

Chaque gardien possède une phase d’attaque normale et une phase intensifiée sous la moitié de sa vie. Les zones visées se fixent pendant les 0,95 dernières secondes de préparation. Une attaque de zone évitée par déplacement ou esquive ouvre une **brèche** de 1,25 s. Un arc turquoise et la mention « BRÈCHE » signalent l’occasion de riposter. L’armure applique un multiplicateur de dégâts de 0,76, porté à 1,48 pendant la brèche. Le vol de vie contre un gardien rapporte 22 % de son effet habituel. Les soins des cartes restent actifs.

Les objets de décor destructibles ouvrent aussi de courtes fenêtres d’action. Le Lotus de verre ralentit les adversaires ordinaires, la Vanne d’air accélère le retour de l’esquive et l’Astrolabe d’ambre accélère la recharge de fusion. Les mouvements réduits conservent les formes des avertissements nécessaires à l’esquive.

![Les cinq gardiens](../assets/lost-bosses.webp)

## Trois dénouements

Après la chute de l’Astrolabe et de ses renforts, deux voies sont toujours ouvertes. Le **Refuge** ferme le passage pour protéger les enfants. **L’Aube dispersée** brise la voûte pour laisser chaque lignée chercher son propre monde. **La Concorde** ouvre les deux rives si la même expédition a rapporté la Graine et la Clef. Chaque choix clôt la tentative. On peut relire les épilogues obtenus sur la carte des royaumes.

La première découverte de chaque dénouement crédite la dynastie de **120 Essence** dans la limite de stockage du jeu. Revoir une fin ne double pas la prime. La somme des trois primes atteint 360 Essence. Les victoires et défaites de cette campagne ont leurs propres compteurs.

## Reprise et compatibilité

La sauvegarde de schéma 4 contient une copie de la Légende et un point de reprise séparé du brouillon et de la campagne initiale. Un retour au Berceau depuis la pause reprend au dernier point enregistré. Il n’existe pas de restauration image par image des projectiles, positions ennemies ou charges partielles.

| Dernier point | Après rechargement |
|---|---|
| Entrée de royaume ou début de vague | Même personnage et statistiques enregistrées, reprise de la vague |
| Choix du passage | Même choix, sans rejouer la troisième vague |
| Gardien secret | Début du duel, aucune relique accordée en avance |
| Relique obtenue | Gain conservé une fois, puis passage au gardien principal |
| Choix de fin | Mêmes reliques et mêmes dénouements disponibles |

L’abandon compte pour une défaite des Royaumes perdus. Relancer une expédition ne remplace jamais une autre en cours sans confirmation. Le retrait de la Légende dans l’arbre ne supprime pas sa copie déjà en mission. En cas d’échec d’écriture, le dernier point confirmé reste disponible. L’écran de bilan propose une nouvelle tentative d’enregistrement. La lecture d’un profil antérieur initialise les découvertes de l’expédition à zéro et préserve le reste de la sauvegarde. Les anciens clients qui prennent en charge le schéma 3 refusent les profils de schéma 4 en écriture.

Si une branche, un brouillon, une mission, l’expédition, l’Essence ou la progression présentent une erreur signalée par le validateur, le profil local reste consultable en lecture seule. Dans **Arbre généalogique**, exporte l’archive originale et conserve-la. Réimporte ensuite une copie. La confirmation remplace le profil par sa partie récupérable et consigne les entrées écartées. Un refus d’écriture laisse l’original intact.

## Vérification

Depuis la racine du dépôt, exécuter `node --test tests/expansion.test.mjs`. Les scénarios couvrent le schéma, les paramètres de son, le maintien du sceau, les zones d’attaque et la brèche, les deux routes du passage, l’import, le retrait du parent, le refus d’écriture et la récompense unique. Le parcours des douze vagues utilise un personnage renforcé, le tir automatique et une commande simulée pour le placement dans le sceau. Il teste les transitions, les dégâts et les décisions dans le moteur. Le calibrage pour des joueurs réels demande des sessions dédiées.
