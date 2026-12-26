# Rapport de validation — Legacy Forge 1.6.0

26 décembre 2026 · [Inventaire](docs/PROGRESSION.md) · [Bible](docs/BIBLE_JEU.md) · [Académie](docs/ACADEMIE.md) · [Héritage](docs/HERITAGE.md) · [Laboratoire](docs/LABORATOIRE.md)

## Contrôles de livraison

- `npm run qa` a validé 31 scripts et 313 tests dans 16 fichiers. Aucun échec, aucune omission. Le contrôle automatique recoupe les mesures de contenu avec le bilan. Les dessins sont inventoriés par case de planche.
- Le serveur local de distribution a répondu HTTP 200 pour l’accueil, le manifeste et les 66 fichiers référencés. Les empreintes SHA-256 concordent avec celles de la distribution. Ce contrôle concerne le serveur local. La version publique se lit dans le manifeste du domaine après le déploiement.
- Le fichier autonome synchronisé contient 32 614 970 octets. Son empreinte SHA-256 est `8633f3dac01293dc30113d204b45f8fff36064393723c94e5f13e2d8435bb09a`. Les cinq nouvelles planches représentent 3 192 970 octets sur les 20 168 040 octets de WebP. Les quatre morceaux et les voix françaises locales avec sous-titres sont conservés.

## Audit et corrections

| Priorité | Risque | Solution vérifiée |
|---|---|---|
| P0 | Une ancienne page filtre les nouvelles décisions ou écrase l’équipement. | Migration au schéma 6, contrôle de révision et lecture seule par l’ancien client. |
| P0 | Un duel ou une série écrase une campagne suspendue. | Copies de combat, aucun crédit de mission, comparaison du profil sérialisé avant et après exercice. |
| P0 | Un nouvel équipement se cumule au rechargement. | Statistiques restaurées depuis le point de reprise. Les durées temporaires sont bornées et les changements verrouillés pour une fiche engagée. |
| P1 | Une défaite ne laisse aucune salle d’entraînement, ou un passage ignoré divulgue un secret. | Enregistrement de la rencontre dans la transaction de vague. Contrôle distinct pour la salle secrète. |
| P1 | Une attaque disparaît sous la réaction aux dégâts. | Le signal du gardien et la salve priment sur la réaction. Les décors disparaissent près de l’héritier. |
| P1 | Un départage favorise une mort rapide ou le calcul bloque la page. | Victoires en premier, médiane des victoires, survie en cas d’échec total. Calcul par lots annulables et relecture par graine. |
| P2 | Un joueur ne peut anticiper le malus. | Codex, parent, révélation, équipement et résumé de pause. Le Sceau est protecteur par défaut. |

Une sauvegarde a été créée en chargeant dans Node les scripts du [commit 1.5.0](https://github.com/darknigthmare/son-of-a-legacy-forge/commit/e57df81) depuis Git. Le profil de contrôle contient une Légende, 120 Essences, les deux combats secrets, le témoignage de la Concorde et deux points de reprise en vague 1, dont une mission avec un enfant de génération 2. La 1.6 conserve les fiches, le brouillon, les deux points, les réglages, les statistiques, les découvertes et le solde. Aucune alerte à la lecture. Après une écriture 1.6, la tentative de l’ancien client renvoie `STALE_SAVE` puis le rechargement passe en lecture seule. La sauvegarde reste intacte.

## Parcours en navigateur

Tests avec Playwright Core sur des profils temporaires. Servir `dist` sur la boucle locale et passer cette URL à chaque script. Les scripts de victoire assistée et le test de la nouvelle édition acceptent également le chemin `PLAY_SON_OF_A_LEGACY_FORGE.html`. Les profils de scénario sont préparés sur la machine de test.

| Script ou parcours | Résultat observé |
|---|---|
| `node scripts/browser-qa.cjs` | Chrome 159.0.8154.113. Douze vagues des Fractures, reprise autour de l’adaptation, trois gardiens, achat et G2. Web local, 196 éliminations et 488 Essences dont 418 après achat. Dans le fichier, 194 éliminations et 486 Essences dont 416 après achat. Victoires accélérées avec 100 000 PV et 5 000 dégâts. |
| `node scripts/expedition-qa.cjs` | Web local et fichier autonome. Légende injectée, 20 000 PV, 3 000 dégâts et placement assisté sur les sceaux. Douze vagues, deux duels secrets et Concorde. Le récit de la Concorde a été conservé sur la révélation de l’enfant G2 après rechargement. Reprise et abandon tactiles vérifiés. |
| `node scripts/lineage-qa.cjs` | Les trois épreuves des Archives inversées avec une Légende de test sans bonus de dégâts. Deux dialogues déclenchés dans le moteur puis décisions tactiles en portrait et paysage, reprise et archivage. |
| `node scripts/mobile-qa.cjs` | Sept commandes accessibles à 390 × 664 puis 844 × 390. Reprise de la forge, des choix de mentor et de la vague, puis abandon avec 32 Essences. |
| `node scripts/metamorph-qa.cjs` | Duel répété, 12 mesures comparées. Double Feu au clavier avec mouvements réduits et sur écran tactile émulé. Métamorphose et ultime, tir et direction avec deux doigts puis annulation des deux contacts, trois tailles de surface. |
| `node scripts/edition-qa.cjs` | Contrôle du Codex, deux parents de test avec Refuge et Aube, fin de vague préparée, choix Enraciner la coque après Null. Après rechargement, deux décisions, vague 4 et Croc solaire conservés. Esquive avancée de l’Astrolabe à 70 %, pause, reprise, répétition, cinq salves de Null. |
| Série LAB2 | Vague 1 avec les douze doubles et deux candidats. Annulation, export de 140 combats et un en-tête, relecture du duel, retour, modification de l’équipement, réimport du code, recalcul identique. Sur écran tactile émulé, 42 combats. Le profil reste inchangé. Nouvelle passe sur l’édition autonome en mode tactile. |
| Défaite sans bonus | Sélection de Pyra et du mentor après rechargements, laboratoire isolé, reprise hors ligne de la même vague. Sans tirer, une défaite, 32 Essences, Codex à 1/78 et import de l’export JSON réussi. |
| WebKit 27.2 sur Windows | Contexte tactile 390 × 664. Menu, Académie, forge, choix des Bottes du vent, combat, pause, rechargement et reprise avec équipement conservé. |

[Académie](PREVIEWS/academie-1.6.jpg) · [Astrolabe](PREVIEWS/astrolabe-1.6.jpg) · [Héritage](PREVIEWS/quai-1.6.jpg) · [Équipement mobile](PREVIEWS/equipement-1.6.jpg) · [Série tactile](PREVIEWS/serie-1.6.jpg)

## Mesures et limites

Une scène de charge dans Chrome contient un gardien, 25 ennemis ordinaires, 100 projectiles et 110 particules. Sur 90 mesures après échauffement, le temps JavaScript du dessin et des indicateurs atteint 1,7 ms en médiane et 2,7 ms au 95e centile en haute qualité à 1 440 × 900. En mode économie à 390 × 664 émulé, les deux mesures sont 1,5 et 2,6 ms. Les intervalles médians entre rappels du navigateur sont de 50 et 33,2 ms pendant ces essais concurrents. Ces mesures isolent la préparation du dessin du reste de la simulation. Elles ne garantissent pas 60 images par seconde.

Aucun Android ou iPhone physique détecté. L’émulation tactile ne vérifie ni chauffe, ni latence audio matérielle, ni retour du verrouillage système. Le contrôle restant consiste à essayer les deux orientations, deux doigts, la reprise après mise en veille, le son français et les modes économie et haute qualité sur chacun des deux systèmes. Une ancienne défaite sans trace exploitable demande de rencontrer à nouveau le gardien. Les victoires assistées contrôlent les transitions et la continuité de la partie. Elles ne mesurent pas la difficulté pour un joueur débutant.

[Rapport de la version précédente](https://github.com/darknigthmare/son-of-a-legacy-forge/blob/e57df81/QA_REPORT.md)
