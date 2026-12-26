# Laboratoire de combat · édition 1.6

[Retour au jeu](../README.md) · [Bible](BIBLE_JEU.md) · [Guide des fusions](FUSIONS.md) · [Les douze doubles](DOUBLES.md)

## Voir ce qu’une lignée change vraiment

Dans **Laboratoire libre**, choisis **Comparer en combat**. Les deux héritiers affrontent séparément la même vague. La forge rapide permet de comparer, par exemple, Pyra × Nyx à Glacia × Verdance contre la Gueule composite. Pour isoler le rôle du second geste, essaie Pyra × Pyra sur la vague 8, note son temps et ses PV perdus puis désactive le second geste avant de recommencer.

1. Choisis pour A et B deux Origines, l’héritier de ta campagne en cours, un héritier de la dynastie ou une fiche importée pendant l’expérience. Le bouton de comparaison de l’écran de révélation du laboratoire préremplit A avec l’enfant que tu viens d’éduquer. Chaque sujet garde sa propre copie de l’équipement.
2. Choisis une vague des Fractures de 1 à 12. Les vagues 4, 8 et 12 comportent un gardien. La graine du combat accepte de 1 à 12 lettres latines sans accent, chiffres, tirets ou traits de soulignement. La modifier renouvelle les entrées et le terrain en gardant les génomes.
3. Lance le duel. Règle la vitesse de lecture, mets les deux combats en pause ou choisis **Voir le bilan** pour calculer la suite. **Rejouer** redémarre la même expérience. **Modifier le duel** permet de changer les paramètres.
4. Dans **Partager ou charger un duel ou une série**, copie le code `LAB1-` pour reproduire les deux combats dans la même édition du jeu. Le code inclut les fiches des deux héritiers, leurs équipements et leurs références parentales. Les historiques de missions, la réserve d’Essence, les préférences et la reprise de campagne en sont exclus. Un duo chargé reste disponible jusqu’à la fermeture du banc ou au prochain import.

## Comparer sur plusieurs terrains

Sélectionne le même héritier pour A et B. Garde son sceau à gauche, change uniquement l’équipement de droite et observe l’effet annoncé. Choisis la vague 8 et **5 graines**, puis **Lancer la série**. Compte dix combats. Chaque essai repart avec les PV complets, les mêmes conditions de terrain et les capacités disponibles. Tu peux interrompre le calcul avant la fin. Les résultats d’une série interrompue sont écartés.

La première graine est celle du duel. Les suivantes sont calculées à partir de son texte. En passant de trois à cinq puis dix graines, tu retrouves tous les premiers terrains dans le même ordre. Coche **Inclure les 12 doubles** pour confronter tes deux candidats à douze héritiers de référence de la forge rapide. Chaque double utilise deux fois la même Origine. Le classement comporte alors quatorze sujets pour 42, 70 ou 140 combats. Même si un double est identique à ton candidat, sa référence reste visible.

### Comprendre le classement

1. Le nombre de victoires prime. Tomber ou atteindre la limite de 60 s donne zéro victoire.
2. À égalité, compare la durée médiane des victoires. Sur un nombre pair, le jeu prend la moyenne des deux durées centrales. Les défaites rapides ne raccourcissent pas cette durée. Sans aucune victoire, le jeu affiche un tiret et privilégie la plus longue durée moyenne de survie.
3. Si nécessaire, le jeu départage les sujets par la moyenne des pourcentages de PV restants. Une égalité parfaite partage le rang. Les mesures sont arrondies au dixième.

Les cartes A et B affichent aussi l’intervalle entre leur victoire la plus rapide et la plus lente. Sous le classement, sélectionne une graine dans **Détail par graine** pour revoir les deux essais correspondants. **Retour au classement** conserve la série complète. Les valeurs du tableau **Moyennes sur tous les terrains** incluent les échecs. Compare le taux de victoire, l’écart de durée et les blessures avant de changer d’équipement. Trois terrains donnent un premier indice, pas une garantie pour la campagne.

### Réutiliser les résultats

- **Exporter les combats (CSV)** télécharge un tableau UTF-8 séparé par des points-virgules. Chaque ligne associe un sujet et une graine à ses réglages, son rang et son relevé. Les nombres utilisent la virgule décimale. Le fichier indique les noms des héros.
- **Copier la série** produit un code `LAB2-` contenant le duo, les équipements, les règles, le nombre de graines et le choix des douze doubles. Colle-le dans la zone de partage puis choisis **Charger le code** et **Lancer la série**. Les combats sont recalculés localement. Un code importé ne peut imposer ni classement ni récompense.
- Les codes `LAB1-` conservent leur fonction de duel. Utilise la même édition pour des comparaisons reproductibles. Les règles de combat et les équipements peuvent évoluer d’une version à l’autre.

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

Les simulations ont des générateurs locaux distincts pour la composition de la vague, les entrées, les apparitions secondaires, les décisions du gardien, les effets de combat et le dessin. Un critique du héros ne change pas la destination de la prochaine téléportation du Progéniteur. Le terrain et les reliques ont la même graine. Les effets des héros, les déplacements, les critiques et la durée de survie des invocateurs peuvent ensuite faire diverger le déroulement.

La comparaison ne crée aucun point de reprise et n’inscrit aucune victoire ou défaite. Le banc n’accorde aucune Essence. Les combats sont silencieux et n’enregistrent aucune commande de jeu. Le calcul d’une série utilise une seule arène à la fois et rend régulièrement la main au navigateur. Fermer le laboratoire arrête le calcul. Le contrôle automatisé se lance avec `node --test tests/bench.test.mjs tests/series.test.mjs`.
