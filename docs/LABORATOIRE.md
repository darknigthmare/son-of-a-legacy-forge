# Laboratoire de combat

[Retour au jeu](../README.md) · [Bible](BIBLE_JEU.md) · [Guide des fusions](FUSIONS.md) · [Les douze doubles](DOUBLES.md)

## Voir ce qu’une lignée change vraiment

Dans **Laboratoire libre**, choisis **Comparer en combat**. Les deux héritiers affrontent séparément la même vague. La forge rapide permet de comparer, par exemple, Pyra × Nyx à Glacia × Verdance contre la Gueule composite. Pour isoler le rôle du second geste, essaie Pyra × Pyra sur la vague 8, note son temps et ses PV perdus puis désactive le second geste avant de recommencer.

1. Choisis pour A et B deux Origines, un héritier de la dynastie ou une fiche importée pendant l’expérience. Le bouton de comparaison de l’écran de révélation préremplit A avec l’enfant que tu viens d’éduquer.
2. Choisis une vague des Fractures de 1 à 12. Les vagues 4, 8 et 12 comportent un gardien. La graine du combat accepte de 1 à 12 lettres latines sans accent, chiffres, tirets ou traits de soulignement. La modifier renouvelle les entrées et le terrain en gardant les génomes.
3. Lance le duel. Règle la vitesse de lecture, mets les deux combats en pause ou choisis **Voir le bilan** pour calculer la suite. **Rejouer** redémarre la même expérience. **Modifier le duel** permet de changer les paramètres.
4. Dans **Partager ou charger un duel**, copie le code `LAB1-` pour reproduire les deux combats dans la même édition du jeu. Le code inclut les fiches des deux héritiers et leurs références parentales. Les historiques de missions, la réserve d’Essence, les préférences et la reprise de campagne en sont exclus. Un duel chargé reste disponible jusqu’à la fermeture du banc.

### Les trois pilotes

- **Mobile · tous pouvoirs** suit un circuit elliptique, esquive à courte portée et tire sur la cible la plus proche.
- **Fixe · tous pouvoirs** ne donne aucune consigne de marche. Les déplacements propres aux pouvoirs restent actifs.
- **Mobile · tir simple** utilise le circuit, l’esquive et le tir de base pour estimer la contribution des pouvoirs par comparaison.

Les deux pilotes équipés tentent d’abord A à partir de 0,8 s, B à partir de 1,4 s, puis la fusion à partir de 2,2 s. Les pouvoirs sont relancés dès que leur recharge et la présence d’une cible le permettent. Cette séquence peut déclencher la forme légendaire. Quand le second geste est activé, le pilote tente la relance 1,5 s après la fusion si sa fenêtre reste ouverte. Le surcoût des doubles s’applique.

## Lire les résultats

| Mesure | Interprétation |
|---|---|
| Issue et durée | Tous les adversaires de la vague ont été vaincus, l’héritier est tombé ou la limite de 60 s a été atteinte. |
| Dégâts utiles | PV effectivement retirés, sans l’excédent du coup fatal. Les dégâts par seconde utilisent la durée du duel de chaque sujet. |
| PV perdus et soin utile | Blessures subies après défenses et soins réellement reçus, limités aux PV manquants. |
| Tirs interceptés | Projectiles adverses retirés par les pouvoirs ou les reliques. Les pétales de givre comptent comme des renvois. Les expirations, sorties du terrain et contacts ordinaires sont exclus. |
| Impacts de projectiles | Une balle perçante peut toucher plusieurs cibles. |
| Cibles touchées et éliminations | Un adversaire blessé plusieurs fois ne compte qu’une fois parmi les cibles. Les ennemis invoqués ou issus d’une division sont des cibles distinctes. |
| Formes légendaires et seconds gestes | Nombre de transformations et relances réussies pendant le combat. |

Un personnage qui finit plus lentement peut infliger davantage de dégâts parce que le gardien a eu le temps d’invoquer des renforts. Pour comparer une paire, garde la même vague et la même graine puis répète l’essai sur plusieurs terrains. La vitesse d’exécution d’un pilote automatique ne prédit pas la maîtrise d’un joueur.

## Conditions de référence

Le banc utilise le moteur de l’arène à pas fixe de 1/60 s dans un terrain logique de 1 280 × 720. Chaque héros conserve sa génération, sa mutation, son éducation et ses caractéristiques. Les adversaires utilisent la difficulté de référence G1. Les cartes de mission, les rangs permanents et les gains de niveau sont désactivés. La forge rapide utilise le Berceau Zéro, l’Académie du Berceau, le Sauvetage impossible et la graine de forge `PRISME`.

Les deux simulations ont des générateurs locaux distincts pour la composition de la vague, les entrées, les apparitions secondaires, les effets de combat et le dessin. Le terrain et les reliques ont la même graine. Les effets des héros, les déplacements, les critiques et la durée de survie des invocateurs peuvent ensuite faire diverger le déroulement.

La comparaison ne crée aucun point de reprise et n’inscrit aucune victoire ou défaite. Le banc n’accorde aucune Essence. Les combats sont silencieux et n’enregistrent aucune commande de jeu. Le contrôle automatisé se lance avec `node --test tests/bench.test.mjs`.
