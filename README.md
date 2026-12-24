# Solive: API de suivi de chantiers BTP

Monorepo Turborepo (npm workspaces) :

- `apps/api` : API REST NestJS, Prisma, PostgreSQL.
- `apps/docs` : portail de documentation pour le front (Scalar, lecture seule), sur http://localhost:3002.
- `packages/shared` : contrats TypeScript (rôles, statuts, entités, `ApiResponse<T>`, `PaginatedResponse<T>`).

## Démarrage depuis un clone neuf

Prérequis : Node 20.19 ou plus (ou 22.12 ou plus), npm 10, Docker avec Compose.

```bash
cp apps/api/.env.example apps/api/.env   # puis changer JWT_SECRET
npm install
npm run db:up      # PostgreSQL 16 sur le port 5433
npm run db:push    # schéma + client Prisma
npm run db:seed    # données de démonstration, relançable sans doublons
npm run dev
```

- API : http://localhost:3001/api
- Documentation Swagger : http://localhost:3001/api/docs (bouton « Authorize » : coller le jeton)
- Santé : http://localhost:3001/api/health

Version compilée : `npm run build`, puis `npm run start -w api`.

### Variables d'environnement (`apps/api/.env`)

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Base de développement |
| `DATABASE_URL_TEST` | Base des tests e2e, **vidée à chaque exécution** ; son nom doit finir par `_test` |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Signature et durée du jeton (`8h` par défaut) |
| `FRONTEND_URL` | Origine autorisée par CORS (`http://localhost:3000` par défaut) |
| `PORT` | Port de l'API (`3001` par défaut) |
| `LOGIN_RATE_LIMIT` | Tentatives de connexion par minute et par IP (`10` par défaut) |

## Portail de documentation

`npm run dev` le lance avec l'API ; `npm run build` produit des fichiers statiques dans `apps/docs/dist`. Il lit `apps/api/openapi.json`, généré au build (non versionné) : après un changement d'API, relancer `npm run dev`. Les guides sont dans `apps/docs/guides`.

## Vérifications

```bash
npm run lint
npm run test       # tests unitaires, sans base de données
npm run test:e2e   # Supertest sur PostgreSQL ; crée et synchronise la base de test
npm run build
```

## Comptes de démonstration

Mot de passe commun : `Solive2026!` (à ne jamais utiliser hors développement).

| E-mail | Rôle | Affectations |
|---|---|---|
| `admin@solive.ma` | ADMIN | tous les chantiers |
| `conducteur@solive.ma` | CONDUCTEUR | tous les chantiers |
| `chef1@solive.ma` | CHEF_CHANTIER | Résidence Atlas (en cours), Immeuble de bureaux Agdal (terminé) |
| `chef2@solive.ma` | CHEF_CHANTIER | Voirie et assainissement Al Massira (en cours) |

## Routes

Toutes sont préfixées par `/api`. ADM = ADMIN, COND = CONDUCTEUR, CHEF = CHEF_CHANTIER.
« Périmètre » : un CHEF n'accède qu'aux chantiers qui lui sont affectés (403 sinon).

| Méthode et route | Rôles | Comportement |
|---|---|---|
| `GET /health` | public | État du service |
| `POST /auth/login` | public | `{ email, password }` → 200 `{ accessToken, user }` |
| `GET /auth/me` | tous | Profil courant |
| `GET /users` (`?role=`) | ADM, COND | Liste paginée ; COND : chefs de chantier seulement |
| `POST /users` | ADM | 201 ; e-mail en double → 409 |
| `GET, PATCH, DELETE /users/:id` | ADM | Suppression refusée (409) si auteur de rapports ou de non-conformités |
| `GET /chantiers` (`?statut=&ville=&chefId=`) | tous, périmètre | Liste paginée avec avancement |
| `GET /chantiers/:id` | tous, périmètre | Détail, lots, 5 derniers rapports |
| `POST /chantiers` | COND, ADM | 201 |
| `PATCH /chantiers/:id` | COND, ADM | `chefId: null` retire le chef |
| `DELETE /chantiers/:id` | COND, ADM | 204 ; supprime aussi lots, rapports et non-conformités |
| `GET /chantiers/:id/lots` | tous, périmètre | Liste paginée |
| `POST /chantiers/:id/lots` | COND, ADM | 201 |
| `PATCH, DELETE /lots/:id` | COND, ADM | 200 / 204 |
| `GET /chantiers/:id/rapports` | tous, périmètre | Du plus récent au plus ancien |
| `POST /chantiers/:id/rapports` | CHEF affecté, COND | 201 ; chantier terminé → 409 |
| `GET /chantiers/:id/incidents` | tous, périmètre | Liste paginée |
| `POST /chantiers/:id/incidents` | CHEF affecté, COND | 201, statut `OUVERTE` |
| `PATCH /incidents/:id/en-correction` | CHEF affecté, COND, ADM | Depuis `OUVERTE` seulement, sinon 409 |
| `PATCH /incidents/:id/cloturer` | COND, ADM | `{ commentaire }` obligatoire ; déjà clôturée → 409 |

### Format des réponses

- Succès : `{ "success": true, "data": ..., "timestamp": "..." }` (sauf les 204, sans corps).
- Listes : `data` vaut `{ items, total, page, limit }` ; `?page=` (défaut 1) et `?limit=` (défaut 20, max 100).
- Erreurs : format NestJS `{ statusCode, message, error }`.
- Identifiants : UUID, sinon 400. Champ inconnu dans un corps ou une requête : 400.

## Décisions

- **Avancement d'un chantier** : moyenne des avancements des lots **pondérée par leur budget prévu**,
  arrondie à 2 décimales ; 0 sans lot ou si le budget total est nul. L'avancement saisi dans un
  rapport est une observation de terrain et ne modifie pas ce calcul.
- **L'administrateur ne saisit ni rapports ni non-conformités** : le brief réserve ces saisies au chef
  affecté et au conducteur. L'administrateur peut les consulter, passer une non-conformité en
  correction et la clôturer.
- PostgreSQL et Prisma : données relationnelles ; les règles métier sont dans les services.
- Une clôture est une mise à jour conditionnelle unique : de deux clôtures simultanées, une seule réussit.

## Sécurité et robustesse

- La garde relit le compte à chaque requête : un compte supprimé reçoit 401, un changement de rôle
  s'applique immédiatement.
- Il reste toujours au moins un administrateur (409 sinon). Un chef qui change de rôle est retiré de ses
  chantiers.
- `POST /auth/login` est limité à 10 tentatives par minute et par adresse IP (`LOGIN_RATE_LIMIT`), 429 au-delà.
- Textes bornés en longueur ; caractère NUL ou surrogate isolé refusés (400) ; dates entre 1900 et 2100.
- Toute requête est journalisée avec sa durée, y compris les refus 401, 403 et 404.

## Limites connues

- Changer un mot de passe n'invalide pas les jetons déjà émis.
- La limite de connexion est tenue en mémoire, par instance ; derrière un proxy, configurer `trust proxy`.
- Une affectation de chef simultanée à son changement de rôle n'est pas verrouillée.
