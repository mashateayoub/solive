# Démarrage

Cette documentation est en lecture seule. Pour essayer des requêtes, utilisez Swagger : `http://localhost:3001/api/docs`.

## Lancer l'API

Depuis la racine du projet, après avoir copié `apps/api/.env.example` vers `apps/api/.env` :

```bash
npm install
npm run db:up
npm run db:push
npm run db:seed
npm run dev
```

L'API écoute sur `http://localhost:3001/api`. Le navigateur n'est autorisé (CORS) que depuis `FRONTEND_URL`, par défaut `http://localhost:3000`.

## Se connecter

```js
const response = await fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'chef1@solive.ma', password: 'Solive2026!' }),
});
const { data } = await response.json(); // { accessToken, user }
```

Envoyez ensuite le jeton avec chaque requête : `Authorization: Bearer <accessToken>`. Il expire au bout de 8 heures par défaut.

## Comptes de démonstration

Mot de passe commun : `Solive2026!` (développement uniquement).

| E-mail | Rôle |
|---|---|
| `admin@solive.ma` | ADMIN |
| `conducteur@solive.ma` | CONDUCTEUR |
| `chef1@solive.ma` | CHEF_CHANTIER |
| `chef2@solive.ma` | CHEF_CHANTIER |
