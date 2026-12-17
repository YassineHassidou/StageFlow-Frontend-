# Démonstration frontend StageFlow

Ce guide suit le parcours étudiant → entreprise → administrateur → convention → stage terminé → évaluation. Il suppose que le backend de démonstration et le frontend sont démarrés selon [le guide de démonstration R11 du dépôt backend](../../StageFlow/docs/R11/DEMARRAGE-DEMO.md). Le backend doit utiliser sa base et son répertoire de fichiers isolés. Son mode d’envoi `LOG` ne transmet aucun courriel.

## Préparation

1. Démarrer le backend de démonstration sur `http://localhost:8080`.
2. Démarrer le frontend avec `npm run dev` dans `StageFlow FE`, puis ouvrir `http://localhost:5173`.
3. Créer un compte entreprise et un compte étudiant avec des adresses fictives.
4. Se connecter avec le compte administrateur de démonstration configuré pour le backend.

## Parcours

### Étudiant

1. Ouvrir **Offres**, rechercher une offre et consulter son détail.
2. Compléter les informations d’identité et le profil si nécessaire; déposer un CV PDF, DOC ou DOCX de 5 Mio maximum.
3. Déposer une candidature avec une motivation de 20 à 3 000 caractères.
4. Dans **Mes candidatures**, vérifier l’état `EN_ATTENTE`, les détails et le CV téléchargeable.

Résultat attendu : la candidature apparaît dans le suivi étudiant et dans les candidatures reçues par l’entreprise propriétaire.

### Entreprise

1. Ouvrir **Mes offres** et créer une offre ouverte avec une date limite future et une capacité positive.
2. Dans **Candidatures reçues**, ouvrir les détails du dossier et télécharger le CV.
3. Accepter la candidature. Vérifier qu’elle passe à `ACCEPTEE` et que la capacité disponible est actualisée.

Résultat attendu : l’entreprise peut consulter et décider les candidatures de ses offres; la confirmation administrative reste à effectuer.

### Administrateur et convention

1. Ouvrir **Gestion des stages**, filtrer `ACCEPTEE` et vérifier le dossier.
2. Vérifier le PDF officiel dans la section Convention, puis confirmer le stage.
3. Vérifier l’état `EN_COURS`, l’envoi simulé en mode `LOG` et l’absence de message affirmant que le destinataire a reçu un courriel.
4. Depuis les détails accessibles à l’étudiant et à l’entreprise, télécharger la convention historique.

Résultat attendu : le stage est confirmé avec le document officiel courant; le document historique reste téléchargeable par les parties autorisées.

### Évaluation finale

1. Se reconnecter avec le compte entreprise.
2. Dans **Candidatures reçues**, filtrer le stage `EN_COURS`, puis choisir **Terminer et évaluer**.
3. Saisir une note entière de 0 à 20 et, si souhaité, un commentaire de 5 000 unités UTF-16 maximum.
4. Valider, puis consulter le dossier côté entreprise et étudiant.

Résultat attendu : le statut devient `TERMINEE`, l’évaluation est consultable et aucune seconde évaluation n’est proposée.

## Contrôles complémentaires

- Tester les vues à 390, 768, 1280 et 1920 px; les contrôles et tableaux doivent rester accessibles sans débordement horizontal de page.
- Pour R10, utiliser le scénario `relance` du guide backend isolé. Une relance est une demande de mise en file, pas une preuve de réception du courriel.
- Après une erreur métier, vérifier que les champs saisis restent présents et que l’interface propose une actualisation lorsque l’état du dossier peut avoir changé.
- Réinitialiser les données de démonstration en recréant la base temporaire plutôt qu’en utilisant une base de production.

## Vérifications de cette session

- `npm run build` : réussi.
- `npm test` : 19 tests réussis, dont tests navigateur Chrome headless avec réponses API simulées.
- Intégration réelle avec Spring Boot : non vérifiée; aucun serveur ne répond sur `localhost:8080`.
- Parcours responsive sur backend réel et autres navigateurs : non vérifiés dans cette session.
