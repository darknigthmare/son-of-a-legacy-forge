# SON OF A…! — Legacy Forge · Bible du jeu

Version documentaire 1.0 · 13 décembre 2026.

> Cette bible consolide le concept et les règles décrits par les sources citées. Une fonction documentée n’est pas une nouvelle validation en jeu. Les pistes ajoutées pour la production sont signalées comme propositions ou critères.

## 1. Concept fondateur

Le 22 août 2026, l’idée demandée est de **sélectionner deux personnages et obtenir leur enfant**, puis d’en faire un jeu entièrement jouable. Legacy Forge transforme cette idée en action-RPG roguelite : choisir deux origines, façonner leur héritier, combattre avec les pouvoirs reçus et transmettre une partie de cette histoire aux générations suivantes. [S1–S2]

Le concept historique évoquait une 3D stylisée. Le dépôt décrit aujourd’hui un moteur **Canvas 2D autonome** pour ordinateur et mobile. La dimension multigénérationnelle est la promesse centrale ; le changement de moteur ne doit pas être supposé déjà réalisé.

## 2. Piliers

1. **Une filiation visible** : statistiques, couleurs, silhouette, éléments et pouvoirs reflètent les parents.
2. **Des héritiers différents** : les faiblesses et les mutations comptent autant que les bonus.
3. **Une éducation qui oriente** : mentor, discipline et événement fondateur constituent trois choix.
4. **Un combat qui éprouve le mélange** : l’enfant possède les pouvoirs parentaux et un pouvoir fusionné.
5. **Une dynastie durable** : un enfant archivé peut devenir parent de la génération suivante. [S1]

La génétique est une fiction ludique déterministe ; elle n’a pas vocation à représenter la biologie humaine.

## 3. Boucle complète

Choisir deux origines ; prévisualiser et créer l’enfant ; prendre les trois décisions d’éducation ; entrer dans un royaume ; combattre ses vagues ; choisir des améliorations ; vaincre son boss ; adapter le build ; poursuivre jusqu’au Progéniteur ; investir l’Essence dynastique ; archiver l’héritier et préparer la génération suivante.

Le **laboratoire libre** permet d’explorer les associations sans les confondre avec la progression de campagne. La campagne met à l’épreuve les choix de filiation et d’éducation au cours de douze vagues réparties sur trois royaumes. [S1]

## 4. Forge, héritage et reproductibilité

Les données de départ contiennent **douze Origines originales et 78 associations**, en comptant les paires de parents identiques. Les origines sont celles du jeu ; une référence générale à des personnages connus dans le brief n’ajoute pas automatiquement leur propriété intellectuelle au roster.

L’héritage porte sur statistiques, couleurs, silhouettes, faiblesses, éléments et pouvoirs. Les mutations rares et les graines déterministes rendent un résultat reproductible. Les codes génétiques sont partageables : une même version des règles et un même code doivent donner la même construction. [S1]

**Critères** : expliquer l’origine d’une aptitude ; distinguer bonus parental et mutation ; empêcher un code importé d’accorder des statistiques hors limites ; garder les anciens codes interprétables lorsque les règles évoluent. Les gènes récessifs et la personnalité figuraient dans la proposition historique : leur profondeur réelle doit être vérifiée avant de les présenter comme des systèmes complets.

## 5. Combat

Le combat est en temps réel : déplacement, visée, attaque principale, deux pouvoirs parentaux, pouvoir fusionné et esquive. Projectiles, effets élémentaires, temps de recharge, critiques, boucliers et vol de vie composent les interactions. Score, combo et expérience récompensent la maîtrise. [S1]

Les cinq archétypes ennemis doivent solliciter des réponses différentes ; les boss sont **Gardien Null, Gueule Composite et Progéniteur**. La montée en difficulté doit demander de mieux exploiter le build, pas seulement d’attendre des améliorations permanentes.

**Proposition de lecture des rencontres** : annoncer une attaque lourde, présenter sa zone de danger, laisser une fenêtre d’esquive et montrer l’effet de l’élément utilisé. Un visuel spectaculaire ne doit pas masquer les temps de recharge ou l’état de l’héritier.

## 6. Progression et univers

La progression d’une mission donne niveaux et adaptations entre royaumes. La progression permanente utilise l’**Essence dynastique** pour **Vitalité, Puissance et Résonance**. L’arbre généalogique constitue une mémoire de la dynastie, pas un simple écran de statistiques.

La fiction proposée dans le concept historique est celle de la **Rupture des Origines**, du **Berceau Zéro** et du **Progéniteur**. Elle donne une raison de recomposer les lignées. Ces éléments narratifs doivent être reliés aux scènes réellement présentes avant d’annoncer une histoire intégralement jouée.

**Proposition éditoriale** : chaque héritier conserve un court portrait de sa filiation et de son événement fondateur ; une génération victorieuse laisse une trace visible dans la forge. Ces ajouts demandent un travail de contenu explicite.

## 7. Contenu et direction artistique

Le socle documentaire comprend douze origines, trois royaumes, douze vagues, cinq archétypes ennemis, trois boss, campagne et laboratoire. Les volumes sont des inventaires de la version décrite, pas la preuve d’une finition commerciale. [S1]

La direction initiale combine comic book, jouet et animation. Dans le rendu Canvas actuel, les héritages doivent se lire dans la palette, la silhouette et les effets. **Critère artistique** : on doit reconnaître les deux influences parentales sans que le personnage devienne une superposition illisible.

Les sons sont synthétisés avec Web Audio. Des signatures distinctes peuvent informer sur attaque, esquive, pouvoir fusionné, mutation et changement de royaume. Les sons essentiels doivent posséder un équivalent visuel.

## 8. Interface, accessibilité et sauvegarde

L’onboarding explique filiation, choix et première mission. Le tactile vise la menace la plus proche ; clavier et souris gardent une visée directe. Qualité, mouvement réduit et contraste renforcé sont documentés. [S1]

La forge est sauvegardée après chaque décision. Une mission reprend **au début de la dernière vague sécurisée**, pas au milieu exact d’une action. Le stockage transactionnel et l’export/import JSON validé protègent l’arbre généalogique et la méta-progression.

**Critère de confiance** : afficher ce qui est conservé après une défaite et ce qui sera rejoué après fermeture. Une génération ne doit pas apparaître deux fois après une reprise ou un import.

## 9. Feuille de route

- Vérifier les 78 associations et la reproductibilité des codes.
- Jouer des lignées spécialisées et mixtes jusqu’aux trois boss.
- Examiner l’utilité des faiblesses et des choix d’éducation.
- Vérifier la transmission d’un enfant archivé vers une génération suivante.
- Tester la fermeture pendant forge, inter-royaume et vague.
- Mesurer lisibilité et jouabilité tactile avant d’ajouter des origines.

Le présent ajout ne change ni les données ni l’équilibrage. Toute nouvelle origine devra définir apparence, rôle, pouvoir, faiblesse, héritage et interactions de fusion.

## Sources

- [S1 — README et contrat du jeu](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/main/README.md).
- [S2 — Provenance](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/main/SOURCE_PROVENANCE.md).
- Idée de sélection de deux parents retrouvée dans les échanges du 22 août 2026 ; univers historique distingué de l’implémentation actuelle.

