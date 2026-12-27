# Diagnostic mobile · Legacy Forge 1.8

**Réglages et accessibilité → Diagnostic mobile** ouvre une séance volontaire. Le test fonctionne en édition web et dans l’édition autonome. Il utilise le moteur du jeu et ses vraies commandes. Il aide à comparer les appareils. Une session en navigateur émulé ne valide pas les écrans tactiles, les haut-parleurs ni le verrouillage d’un téléphone physique.

## Parcours comparatif sur iPhone et Android

1. Utilise la même version sur les deux appareils. Depuis l’arbre, exporte la sauvegarde et importe cette copie sur le second appareil. Si celui-ci possède sa propre dynastie, exporte-la avant tout remplacement. Évite de jouer une campagne entre les mesures. Choisis la même qualité graphique, le même contraste et la même réduction des mouvements.
2. Appuie sur **Tester un effet**, puis **Voix et sous-titres**. Vérifie à l’oreille le son, et lis la réplique « Deux lignées. Un seul cœur. ». Si le son ou les sous-titres sont désactivés dans tes réglages, le test conserve ce choix. Une voix française installée localement peut être proposée par le navigateur. Aucun profil vocal n’est créé.
3. Lance le test en portrait. Maintiens **●** tout en déplaçant le stick avec un autre doigt. **Duo ✓** apparaît dès que le moteur reçoit ensemble une commande de mouvement non nulle et le tir tactile de deux contacts distincts. Essaie **A**, **B**, **F** puis **↯**. Au clavier, utilise les flèches, **J**, **1**, **2**, **R** et **Espace**.
4. Tourne l’écran en paysage et laisse la disposition se stabiliser au moins une seconde. Refais les appuis simultanés. Vérifie le dégagement autour de la caméra frontale et de la barre d’accueil.
5. Avec les deux doigts sur les commandes, verrouille brièvement le téléphone. Reviens au jeu. La pause doit attendre **Reprendre**. Vérifie l’absence de mouvement ou de tir résiduel. Un système qui ferme l’onglet perd la séance de diagnostic, conservée uniquement en mémoire.
6. Termine le **Test rapide** de 30 secondes ou l’**Endurance** de 10 minutes. Pour écourter la séance, utilise **Ⅱ → Voir le bilan**. **Échap** donne accès aux mêmes options. **Retour au menu** permet de quitter sans bilan. Une seconde passe silencieuse permet de vérifier les sous-titres indépendamment des haut-parleurs.
7. Choisis le support et renseigne les quatre observations manuelles. Pour la pause, valide uniquement un essai de verrouillage suivi d’une reprise explicite sans tir résiduel. Si tu n’as pas écouté, conserve **Non vérifié**. Un changement d’onglet ne valide pas le verrouillage.
8. Utilise **Copier le code REP1** après avoir renseigné tes réponses. Conserve le code avant de quitter le bilan. Si le presse-papiers refuse l’accès, copie la sélection. **Copier les mesures** donne le détail en texte lisible.

## Comparer deux relevés

Sur le second appareil, ouvre **Comparer avec un autre relevé** au bilan et colle le premier code en B. Pour comparer deux codes déjà conservés, ouvre **Comparer deux relevés** depuis l’accueil du diagnostic. Colle les codes en A et B et appuie sur **Comparer**. Tu peux inverser les colonnes en échangeant les codes.

Le tableau signale les sauvegardes, versions, durées et réglages visuels différents. Il avertit aussi en cas de test écourté, de sauvegarde en lecture seule ou d’absence de mesures d’images. La qualité indiquée est celle que le moteur applique réellement. Les préférences du système peuvent réduire les mouvements. Les gestes et la charge effective dépendent de la partie. Les réponses manuelles et la nature du support sont déclaratives. Un code ne prouve aucune validation physique.

## Repère 01

Chaque appareil part de la même fusion Feu × Foudre, graine de forge `PRISME`, Sceau d’ambre et rangs du Berceau à zéro. La Nurserie accueille 24 entrées programmées sur trois cycles. Les entrées ont leur propre source pseudo-aléatoire. Le défilement, la cadence et les commandes du joueur peuvent faire diverger un combat. Un K.-O. rend toute sa vie à la copie avec une seconde de protection. Ni niveau, ni archivage, ni Essence, ni remplacement de la forge ou des campagnes.

En endurance, le moteur lance vingt séquences successives de trente secondes. Il retire les assaillants restants, les projectiles hostiles et le butin entre deux séquences. Le héros conserve sa position, ses PV et ses recharges. Aucune intervention n’est nécessaire entre les séquences. Compare en particulier le 95e centile de la première minute à celui de la dernière.

Le moteur limite le pas de simulation à 34 ms par image. Dix minutes de jeu peuvent donc demander davantage de temps réel. Les pauses ne comptent pas dans le chronomètre.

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

Le jeu ne transmet aucun relevé. Le code REP1 contient des mesures agrégées, les réponses, les réglages visuels, la version et une somme de contrôle de 32 bits. Cette dernière dépend de la date de création, de la dynastie, des reprises, du brouillon, de l’Essence, de la progression et des statistiques. La révision et la dernière date d’écriture changent à l’import et sont exclues. Une collision reste possible. Deux relevés d’une même sauvegarde peuvent être rapprochés.

Le code ne contient aucun nom d’héritier, date brute, nom de voix, modèle de téléphone, code de sauvegarde ou historique brut des appuis. Il est lu localement dans le diagnostic et ne peut pas restaurer une partie. Les mesures restent en mémoire le temps de l’écran. Refaire le diagnostic crée une nouvelle séance.

## Vérification automatique

`node --test tests/device.test.mjs tests/mobile-comparison.test.mjs` contrôle les mesures, le profil réimporté, le rejet des codes invalides, les vingt séquences et l’absence d’écriture du diagnostic.

Avec Playwright Core, Chrome et WebKit disponibles, exécute `node scripts/device-qa.cjs http://127.0.0.1:48813/` sur une distribution locale. L’option `--long` sélectionne dix minutes, et `--fast` accélère la simulation pour vérifier les transitions. Les temps d’un essai accéléré sont inexploitables pour comparer les performances. La validation matérielle reste une opération séparée sur chaque appareil.
