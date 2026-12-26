# Académie des gardiens · Legacy Forge 1.6

Le Berceau garde l’empreinte de chaque gardien rencontré. Ouvre **Académie des gardiens** depuis le menu ou le Codex. L’écran indique les rencontres enregistrées sur huit. Sélectionne une silhouette scellée pour connaître son lieu de rencontre.

## Accès et reprise

- Dans les Fractures et les Royaumes perdus, atteindre la vague du gardien suffit. La défaite conserve la rencontre si le point de reprise a été enregistré.
- Dans chacun des deux premiers Royaumes perdus, reste dans le losange pendant 0,85 s avant la quatrième vague. Accepte le passage après la troisième vague. Le choix de continuer sur la voie principale garde le gardien secret caché.
- Les sauvegardes 1.5 restent utilisables. Le palmarès de la première campagne, les résultats encore présents dans les fiches, les reprises actives, les royaumes franchis et les reliques découvertes témoignent des rencontres passées. Une ancienne défaite sans trace demande une nouvelle rencontre.
- Le registre utilise les identifiants `academy_…` de `progression.unlockedFeatures` dans la transaction du point de reprise. Aucun fichier séparé à synchroniser. La limite existante de 100 identifiants est conservée.

## Préparer une séance

Choisis une copie de ton héritier en mission, en expédition ou dans la dynastie. Si l’arbre est vide, le Berceau prête un héritier de la forge libre. La copie commence au niveau 1 avec ses pouvoirs, son équipement et les rangs permanents du Berceau. L’Académie conserve le terrain et les invocations du gardien. Les escortes qui arrivent au début de la vague restent hors de l’exercice.

| Exercice | But | Repère |
|---|---|---|
| Duel libre | Vaincre le gardien | La victoire clôt immédiatement le duel, même si des petits survivent. |
| Esquive | Survivre à cinq salves | Le gardien est invulnérable. Les invocations restent vulnérables. |
| Esquive avancée | Survivre à cinq salves difficiles | Placement et ouverture modifiés dans les Fractures. Phase II dès le départ dans les Royaumes perdus. |

Le **ralenti à 70 %** s’applique à tout le combat, déplacements et recharges compris. Le chronomètre mesure le temps du jeu. Après la cinquième attaque, tiens encore 4,65 secondes pour laisser se résoudre les tirs décalés et les projectiles. La séance peut encore être perdue dans cet intervalle.

## Carnet des attaques

| Gardien | Signe à lire | Travail avancé |
|---|---|---|
| Gardien Null | Quatorze éclats forment un anneau. Franchis un intervalle. | Départ plus proche du centre de la salve. |
| La Gueule composite | Sors du cercle avant la frappe. | Trois petits apparaissent avec la première onde. |
| Le Progéniteur | Trois rafales visent le même point. Garde ton mouvement latéral. | La première téléportation précède les rafales. |
| La Tisseuse | Les fils se figent avant de se tendre. | Quitte aussi le disque qui apparaît à tes pieds. |
| L’Orchidée | Cherche une issue entre les pétales. | Cinq pétales entourent la fleur centrale. |
| Le Léviathan | Quitte le couloir puis évite les deux éventails. | La charge s’allonge et les tirs accélèrent. |
| Le Péager | Le harpon te rapproche des projectiles s’il te blesse. | Trois harpons couvrent l’avant du gardien. |
| L’Astrolabe | Passe entre les rayons avant le tir circulaire. | Huit rayons et un anneau qui alterne entre deux distances. |

Dans les Royaumes perdus, sortir de la zone rouge ou esquiver à l’impact ouvre une brèche pendant 1,25 s. Profite de cette fenêtre pour lancer ta fusion en duel.

## Commandes et bilan

Déplace-toi avec les flèches, ZQSD ou WASD. Maintiens **J** ou le clic pour tirer. Utilise **1**, **2**, **R** et **Espace** pour les pouvoirs, la fusion et l’esquive. Sur écran tactile, utilise le stick, **●**, **A**, **B**, **F** et **↯**. La pause s’ouvre avec **Échap**, le bouton **Ⅱ** ou la perte de focus.

Chaque résultat compte le temps de jeu, les salves déclenchées, les esquives effectivement lancées, les coups reçus et les PV réellement perdus. Le dernier compteur affiche les dégâts au gardien en duel ou les pouvoirs déclenchés en exercice d’esquive. Dans les Royaumes perdus, ce compteur indique les brèches obtenues. **Recommencer** conserve les réglages et rappelle le résultat de l’essai précédent. Les valeurs disparaissent en changeant d’exercice ou en quittant l’Académie.

Une réussite sans coup reçu vaut **Or**. Un ou deux coups valent **Argent**. Au-delà, terminer l’exercice vaut **Bronze**. Le rang apparaît uniquement sur ce bilan. La séance ne donne ni Essence, ni titre, ni souvenir, ni relique permanente. Les deux reprises, le brouillon, les héritiers et les statistiques de campagne restent intacts. **Changer d’exercice** revient à la fiche. **Retour au menu** permet de reprendre la partie sauvegardée.

## Vérification

Depuis la racine du dépôt, exécuter `node --test tests/academy.test.mjs`. Les exercices utilisent le moteur des deux campagnes. Les tests de durée protègent la copie de combat pour observer les cinq salves entières. Les tests de défaite, de refus d’écriture et de sortie contrôlent séparément les pertes de PV, les identifiants de rencontre et l’intégrité du profil.
