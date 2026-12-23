# Solive : backlog priorisé

Priorités : **P1** indispensable, **P2** importante, **P3** amélioration. Le découpage suit le calendrier J1 à J10 du brief. Les références BE-xx sont les critères de performance du brief.

## E1 : socle et sécurité

| US | Jour | Prio | En tant que… je veux… | Critères d'acceptation | État |
|---|---|---|---|---|---|
| US1.1 | J2 | P1 | développeur, un socle typé et modulaire | Build en mode strict sans `any` ; 6 modules ; contrats dans `packages/shared` ; seed relançable avec utilisateurs, 3 chantiers, lots et incidents (BE-01, BE-02, BE-11) | Fait |
| US1.2 | J3 | P1 | utilisateur, me connecter | Login 200 avec JWT (`sub`, `email`, `role`) et profil ; 401 identique pour e-mail inconnu et mauvais mot de passe ; hash jamais renvoyé ; `GET /auth/me` | Fait |
| US1.3 | J4 | P1 | administrateur, protéger les routes par rôle | 401 sans jeton valide ; 403 si rôle insuffisant ; CORS limité à `FRONTEND_URL` (BE-05) | Fait |
| US1.4 | J3 | P2 | administrateur, gérer les comptes | CRUD réservé à l'admin, filtre par rôle, e-mail unique (409) ; le conducteur peut lister les chefs seulement | Fait |

## E2 : chantiers et lots

| US | Jour | Prio | En tant que… je veux… | Critères d'acceptation | État |
|---|---|---|---|---|---|
| US2.1 | J5 | P1 | conducteur, créer et suivre les chantiers | Création 201 avec DTO validé ; liste paginée filtrée par statut, ville, chef ; détail avec lots et 5 derniers rapports ; `chefId` doit être un chef ; fin prévue pas avant le début ; champ inconnu : 400 (BE-03, BE-04) | Fait |
| US2.2 | J5 | P1 | chef, ne voir que mes chantiers | Liste limitée aux chantiers affectés ; détail d'un autre chantier : 403 (BE-06) | Fait |
| US2.3 | J6 | P1 | conducteur, découper un chantier en lots | Avancement de 0 à 100 ; avancement global pondéré par le budget ; identifiant mal formé : 400 (BE-07) | Fait |
| US2.4 | J7 | P2 | exploitant, diagnostiquer l'API | Réponses au format `ApiResponse<T>` ; journal méthode, URL, durée ; `GET /health` public (BE-10) | Fait |

## E3 : terrain et qualité

| US | Jour | Prio | En tant que… je veux… | Critères d'acceptation | État |
|---|---|---|---|---|---|
| US3.1 | J8 | P1 | chef, saisir le rapport du jour | Chef affecté ou conducteur ; 403 pour un chef non affecté ; 409 sans écriture sur un chantier terminé (BE-08) | Fait |
| US3.2 | J9 | P1 | chef, déclarer une non-conformité | Chef affecté ou conducteur ; statut initial OUVERTE ; gravité obligatoire | Fait |
| US3.3 | J9 | P1 | conducteur, clôturer une non-conformité | Commentaire obligatoire ; chef : 403 ; seconde clôture : 409 (BE-09) | Fait |
| US3.4 | J10 | P1 | évaluateur, vérifier la livraison | `lint`, `test`, `test:e2e`, `build` sans erreur ; Swagger sur `/api/docs` ; README et `.env.example` (BE-11) | Fait |

## Ajouté en cours de route (hors brief)

| US | Prio | Sujet | État |
|---|---|---|---|
| US4.1 | P2 | Rôle et existence du compte relus à chaque requête | Fait |
| US4.2 | P2 | Entrées extrêmes et accès concurrents : jamais de 500 sur les cas testés | Fait |
| US4.3 | P2 | Limite de tentatives de connexion | Fait |

## Reste à faire

| US | Prio | Sujet | Critère d'acceptation |
|---|---|---|---|
| US5.1 | P2 | Invalider les jetons au changement de mot de passe | Un jeton émis avant le changement reçoit 401 |
| US5.2 | P2 | Traiter les alertes `npm audit` | Plus d'alerte « high » en production, ou exception justifiée |
| US5.3 | P3 | Verrouiller l'affectation pendant un changement de rôle | Un non-chef ne peut jamais rester affecté, même en concurrence |
| US5.4 | P3 | Limite de connexion derrière un proxy et sur plusieurs instances | Compteur partagé et IP réelle du client |

## Vérifications de J2 à J10

À la fin de chaque jour : `npm run build` et `npm run test` sans erreur. À partir de J4, ajouter `npm run test:e2e`. J10 : les quatre scripts, sur un clone neuf.
