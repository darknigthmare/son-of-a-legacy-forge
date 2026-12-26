# Diagnostic mobile · Legacy Forge 1.7

**Réglages et accessibilité → Diagnostic mobile** ouvre une séance volontaire. Le test fonctionne en édition web et dans l’édition autonome. Il utilise le moteur du jeu et ses vraies commandes. Il aide à comparer les appareils. Une session en navigateur émulé ne valide pas les écrans tactiles, les haut-parleurs ni le verrouillage d’un téléphone physique.

## Parcours comparatif sur iPhone et Android

1. Sur chaque appareil, utilise la même version du jeu et choisis la même qualité graphique. Note les options de contraste et de mouvements réduits. Ces préférences restent inchangées pendant la séance.
2. Appuie sur **Tester un effet**, puis **Voix et sous-titres**. Vérifie à l’oreille le son, et lis la réplique « Deux lignées. Un seul cœur. ». Si le son ou les sous-titres sont désactivés dans tes réglages, le test conserve ce choix. Une voix française installée localement peut être proposée par le navigateur. Aucun profil vocal n’est créé.
3. Lance le test en portrait. Maintiens **●** tout en déplaçant le stick avec un autre doigt. **Duo ✓** apparaît dès que le moteur reçoit ensemble une commande de mouvement non nulle et le tir tactile de deux contacts distincts. Essaie **A**, **B**, **F** puis **↯**. Au clavier, utilise les flèches, **J**, **1**, **2**, **R** et **Espace**.
4. Tourne l’écran en paysage et laisse la disposition se stabiliser au moins une seconde. Refais les appuis simultanés. Vérifie le dégagement autour de la caméra frontale et de la barre d’accueil.
5. Avec les deux doigts sur les commandes, change d’application ou verrouille brièvement le téléphone. Reviens au jeu. La pause doit attendre **Reprendre**. Vérifie l’absence de mouvement ou de tir résiduel. Un système qui ferme l’onglet perd la séance de diagnostic, conservée uniquement en mémoire.
6. Attends les **30 secondes de combat** ou utilise **Ⅱ → Voir le bilan**. **Échap** donne accès aux mêmes options. **Retour au menu** permet de quitter sans bilan. Compare les deux séances complètes dans les mêmes conditions. Une seconde passe silencieuse permet de vérifier les sous-titres indépendamment des haut-parleurs.
7. Utilise **Copier les mesures** pour conserver le texte si nécessaire. Si le navigateur refuse l’accès au presse-papiers, sélectionne et copie le texte proposé. Le jeu ne transmet aucun résultat.

## Repère 01

Chaque appareil part de la même fusion Feu × Foudre, graine de forge `PRISME`, Sceau d’ambre et rangs du Berceau à zéro. La Nurserie accueille 24 entrées programmées sur trois cycles. Les entrées ont leur propre source pseudo-aléatoire. Le défilement, la cadence et les commandes du joueur peuvent faire diverger un combat. Un K.-O. rend toute sa vie à la copie avec une seconde de protection. Ni niveau, ni archivage, ni Essence, ni remplacement de la forge ou des campagnes.

Le moteur limite le pas de simulation à 34 ms par image. Trente secondes de jeu peuvent donc demander davantage de temps réel. Les pauses ne comptent pas dans le chronomètre.

![Relevé de contrôle en émulation tactile](../PREVIEWS/diagnostic-1.7.jpg)

## Lire les résultats

| Relevé | Ce qu’il mesure | Limite |
|---|---|---|
| Tactile | Pic de contacts, annulations et stick actif avec tir simultané | Un système qui intercepte un geste peut annuler le contact. Un ordinateur sans commandes tactiles affiche une couverture partielle. |
| Orientation | Passage portrait/paysage et dernier relevé stabilisé dans chaque sens | La taille de la fenêtre peut aussi changer sans rotation physique. |
| Cibles | Largeur et hauteur du stick, des cinq actions et de la pause en pixels CSS. Contrôle du centre, des bords et des intersections des rectangles. | Le repère de confort de 44 pixels ne garantit pas la précision du doigt. Les rectangles englobants peuvent se toucher alors que les disques sont séparés. |
| Pause | Masquages signalés par le navigateur, retours avec jeu suspendu et état des entrées en pause | La perte de focus peut déclencher une pause sans signal de masquage. |
| Images | Intervalles entre rappels d’animation consécutifs pendant le jeu actif | Ce sont les délais de planification du navigateur. Les pauses sont exclues. |
| Commande → dessin | Du traitement d’un appui clavier, souris ou tactile à la fin du dessin JavaScript suivant | La mesure exclut le matériel tactile, le délai de présentation du GPU et le rafraîchissement physique. Les appuis en recharge sont compris. |
| Écoute | Demande d’effet, de lecture française locale et visibilité de la bande de sous-titres | Le jeu n’écoute aucun microphone. Seul le joueur peut confirmer ce qu’il entend. |

La médiane et le 95e centile sont les valeurs observées aux rangs arrondis au supérieur. Une poignée de mesures donne une indication limitée. Aucun débit d’images ni délai matériel n’est garanti.

Le bilan n’inclut aucun nom d’héritier, identifiant de profil, nom de voix, modèle de téléphone, code de sauvegarde ou historique brut des appuis. Les mesures sont conservées en mémoire le temps de l’écran. Refaire le diagnostic crée une nouvelle séance.

## Vérification automatique

`node --test tests/device.test.mjs` contrôle les calculs, les appuis simultanés, les cibles inaccessibles, la pause, les paramètres de référence, le K.-O., la sortie et l’intégrité du profil. La validation matérielle reste une opération séparée sur chaque appareil.
