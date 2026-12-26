# Les voix de la lignée

[Arbre et bible](BIBLE_JEU.md) · [Traverser les Royaumes perdus](EXPANSION.md) · [Inventaire](PROGRESSION.md)

## De la dernière étoile à la forge

À la fin d’une expédition victorieuse, la Légende qui a traversé le verre peut transmettre son choix. La récompense de 120 Essence reste réservée à la première découverte d’une fin dans la sauvegarde. Deux Légendes peuvent porter le même récit en gagnant chacune leur propre traversée.

| Décision | Objet du récit | Ce que découvre l’enfant |
|---|---|---|
| Le Refuge | Un pépin de verre | Les noms sont devenus des racines. Un enfant peut veiller sur eux en gardant la couronne ou semer le Verger au loin avec ses éclats. |
| L’Aube dispersée | Un fragment de voûte | Un signal rejoint les navires. Selon le geste choisi à la Nurserie, le registre devient une liste de recherche ou les veilleuses dessinent une carte. |
| La Concorde | Une clef enracinée | Les deux rives se répondent. La Gueule apprend la première traversée ou le geste qui sauve une seconde personne. |

1. Après la victoire, ouvre **Voir l’héritage**. La carte montre les deux parents, l’héritier choisi et ses enfants directs. Les portraits liés ouvrent une autre branche. Au-delà de deux enfants, la liste donne accès à toute la fratrie.
2. Choisis **Forger sa descendance**, puis le second parent et l’éducation. La révélation donne la parole au nouvel enfant. L’objet transmis et les souvenirs de combat ont des rôles différents. Les objets des dénouements influencent le récit sans modifier les statistiques.
3. En campagne, chaque Chronique présente une scène liée à la famille. Les deux décisions ont chacune leur réplique. Tu peux toujours passer une scène. La première décision prise reste celle du personnage lors d’une revanche.
4. Dans l’arbre, **Voir la fiche** permet de relire les réponses choisies. Dans les Royaumes perdus, ouvre un dénouement déjà découvert pour retrouver ses témoins locaux.

## Quand deux branches se rejoignent

Les récits sont enregistrés au moment de la sélection du parent. Une nouvelle traversée ne change pas un brouillon en cours ou la naissance d’un personnage déjà archivé. Retire le parent de la forge et sélectionne-le de nouveau si tu souhaites utiliser ses derniers choix.

Les décisions personnelles du parent arrivent en premier, de la plus récente à la plus ancienne. Viennent ensuite les récits de ses ascendants. Les deux parents participent à la transmission, A puis B. Si un dénouement est présent deux fois, le premier témoin est retenu pour la narration. Chaque chapitre passe au récit suivant, en boucle. Trois dénouements permettent donc de faire entendre une voix différente dans chacun des trois chapitres.

Les trois lettres de naissance, neuf variantes de scène et dix-huit réponses accompagnent les trois Chroniques existantes. Elles ne constituent pas des vagues ou des chapitres supplémentaires.

## Continuité des sauvegardes

- Le schéma 5 conserve les découvertes de la version 1.4. Les anciennes archives ne précisaient pas qui avait choisi chaque fin. Seule une nouvelle traversée attribue une fin à une Légende locale.
- Le bilan, la récompense et la transmission sont validés en une seule écriture. Si elle échoue, le dernier point de reprise confirmé reste disponible. L’abandon et la défaite ne transmettent aucun dénouement.
- Retirer une branche n’efface pas le récit déjà reçu par un enfant. L’ascendant absent porte la mention **Hors archives**. Une expédition reprise avec la copie d’un parent retiré peut encore donner la récompense globale sans recréer sa fiche.
- Les codes génétiques SOA1 conservent les témoins d’un enfant et les décisions d’une Légende. L’import d’un code seul ne crédite aucune Essence et ne remplit pas le registre local des expéditions. Pour transférer l’ensemble de la progression, exporte la sauvegarde depuis l’arbre.
- Les témoins sont limités à trois par parent. Une naissance avec le même couple, la même éducation et la même graine garde ses tirages. Si les récits transmis changent, l’identité de l’enfant change pour préserver les deux histoires.
- Les entrées invalides du registre déclenchent la protection en lecture seule et permettent d’exporter les données originales. Les contrôles automatisés sont dans [heritage.test.mjs](../tests/heritage.test.mjs).
