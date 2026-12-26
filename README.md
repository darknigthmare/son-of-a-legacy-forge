# SON OF A…! — Legacy Forge

Jeu d’action-RPG roguelite autonome pour navigateur. Choisissez deux origines, façonnez leur enfant, combinez leurs pouvoirs et traversez douze vagues réparties dans trois royaumes afin de bâtir une dynastie sur plusieurs générations. Dans la version **1.3.0**, ouvrez le Codex des lignées pour suivre vos découvertes ou essayez Pyra et Nyx. Leur fusion attire un groupe avant de l’embraser.

[Jouer sur le Web](https://son-of-a-legacy-forge.vercel.app/) · [Bible du jeu](docs/BIBLE_JEU.md) · [Progression du projet](docs/PROGRESSION.md) · [Tests et limites](QA_REPORT.md) · [Versions](CHANGELOG.md)

![Accueil de Legacy Forge](PREVIEWS/menu-1.3.jpg)

## Nouveautés de la 1.3

- **Transmission** — après une défaite réelle face à Null, une esquive à travers ses tirs peut léguer Sous le verre. Les deux autres souvenirs répondent à la Gueule et à la Couronne. Le premier choix de niveau permet d’équiper un souvenir au lieu d’une carte.
- **Chroniques** — trois récits illustrés et six décisions. Le deuxième chapitre demande un descendant. Les réponses se lisent sur la fiche du héros et dans l’arbre. Une scène passée reste disponible lors d’une revanche.
- **Combat** — 22 effets de fusion différenciés, 12 armures d’ascension, aperçu des poses à la révélation, mouvements et récupération des boss.
- **Archives inversées** — une Légende ouvre trois épreuves sur une copie du personnage. Déjouez votre reflet, protégez le Clone pendant 18 secondes, puis partagez un geste avec le prototype avant de combattre Null ensemble. Le record est conservé. Le défi doit être terminé en une session.

![Chroniques de la Rupture](PREVIEWS/chroniques-1.3.jpg)

## Lancer le jeu

### Méthode la plus simple

1. Décompressez l’archive.
2. Double-cliquez sur `PLAY_SON_OF_A_LEGACY_FORGE.html`.
3. Le jeu s’ouvre directement dans Edge, Chrome ou Firefox, sans installation.

Sous Windows, `LANCER_LE_JEU.bat` ouvre automatiquement ce fichier.

### Version source / PWA

Le fichier `index.html` utilise les sources séparées du dossier `src`. Pour profiter du cache hors connexion et de l’installation PWA, servez le dossier avec un serveur local ou déployez-le comme site statique.

Pour un essai local avec Python, lancez la commande suivante depuis le dépôt.

```bash
python -m http.server 4173
```

Ouvrez ensuite `http://localhost:4173`.

## Commandes

| Action | Commande |
|---|---|
| Déplacement | ZQSD, WASD ou flèches |
| Visée | Souris |
| Attaque principale | Clic gauche ou J, visée automatique avec le pointeur hors de l’arène |
| Pouvoir du parent A | 1 |
| Pouvoir du parent B | 2 |
| Pouvoir fusionné | R |
| Esquive | Espace |
| Pause | Échap |

Des commandes tactiles apparaissent automatiquement sur téléphone ou tablette, y compris en paysage. La visée tactile sélectionne la menace la plus proche.

## Contenu jouable

- 12 Origines originales et 78 associations de départ en comptant les lignées spécialisées avec deux parents identiques.
- Héritage des statistiques, couleurs, silhouettes, éléments et pouvoirs. Les faiblesses décrivent un trait narratif de la lignée.
- 22 synergies nommées, toutes dotées d’un effet propre. Braise du Voile attire et brûle, Lithophone dissipe une salve et Hiver Vivant intercepte jusqu’à trois tirs.
- Codex avec 78 paires à archiver, 6 mutations à découvrir, 3 boss à vaincre et 15 rangs d’héritage à acheter.
- Trois décisions d’éducation par enfant : mentor, discipline et événement fondateur.
- Mutations rares, graines déterministes et codes génétiques partageables.
- Système de combat temps réel avec attaques, esquive, statuts élémentaires, projectiles, particules et temps de recharge.
- 12 vagues, cinq archétypes ennemis, trois royaumes et trois boss : Gardien Null, Gueule Composite et Progéniteur.
- Améliorations de niveau et adaptations entre les royaumes.
- Score, combo, expérience, soins, critique, boucliers, vol de vie et Essence dynastique.
- Sauvegarde locale transactionnelle, reprise au début de la vague courante, export/import JSON validé et arbre généalogique.
- Méta-progression permanente : Vitalité, Puissance et Résonance peuvent être améliorées avec l’Essence.
- Onboarding, réglages de qualité, mouvements réduits et contraste renforcé.
- Les enfants archivés deviennent des parents jouables pour les générations suivantes.
- Mode campagne et laboratoire libre.
- Version autonome jouable hors connexion, sans ressource graphique externe.

## Sauvegarde

La progression est enregistrée dans le stockage local du navigateur. La forge est sauvegardée à chaque décision et une mission commencée reprend au début de la dernière vague sécurisée. L’écran **Arbre généalogique** permet aussi d’exporter une copie JSON validée et de la réimporter ultérieurement.

Exportez la dynastie avant de déplacer le fichier autonome ou de changer de navigateur. Le schéma 3 relit les profils 1.2. Un code `SOA1-` transmet une fiche individuelle avec son prestige, ses souvenirs et ses décisions. Le journal des missions et les achats font partie de la sauvegarde JSON.

En cas d’erreur de stockage, vérifiez l’alerte avant de quitter. Une autre fenêtre peut avoir modifié la campagne. Une archive illisible ou d’une version future reste exportable. La limite est de 300 héritiers et 30 bilans récents par fiche, sous réserve de l’espace disponible. Le laboratoire reste indépendant.

![Bilan après une défaite](PREVIEWS/archive-1.2.jpg)

## Structure

- `PLAY_SON_OF_A_LEGACY_FORGE.html` : édition autonome en un seul fichier.
- `index.html` : édition web/PWA.
- `styles.css` : interface et responsive.
- `src/data.js` : roster, éléments, royaumes, ennemis et améliorations.
- `src/fusion.js` : génération déterministe des héritiers.
- `src/arena.js`, `src/signatures.js` et `src/reverse.js` gèrent la campagne, les effets de fusion et le défi du miroir.
- `src/story.js` et `src/journal.js` gèrent les souvenirs, les décisions et les pages illustrées.
- `src/art.js`, `src/render.js` et `assets/` réunissent les treize planches WebP, les personnages hybrides, leurs poses et les effets Canvas 2D.
- `src/validation.js` : validation et migration des données persistées.
- `src/storage.js` : dynastie, checkpoints et transactions de sauvegarde.
- `src/audio.js` : effets audio synthétisés par Web Audio.
- `scripts/` : gates de test, build reproductible et génération du standalone.

## Développement et validation

Avec Node.js, les contrôles du moteur et la génération du jeu fonctionnent sans dépendance de production.

    npm run lint
    npm test
    npm run build
    npm run progression
    npm run qa

La commande `qa` vérifie les scripts, les tests, les chiffres de la documentation et le build dans `dist/`. Pour actualiser aussi le fichier autonome suivi dans Git, exécutez la commande suivante.

    npm run sync:standalone

Les [scénarios Chrome](QA_REPORT.md) utilisent `playwright-core` comme outil de développement facultatif. La simulation de victoire est limitée aux fichiers et serveurs locaux.

## Compatibilité

Résolution recommandée : 1280×720 ou davantage. Le jeu adapte l’interface aux écrans plus petits et propose des contrôles tactiles pour les appareils à pointeur grossier. Les graphismes sont dessinés en temps réel dans le navigateur et ne nécessitent aucune carte graphique particulière.
