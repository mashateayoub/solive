# Conventions

## Enveloppe des réponses

Toute réponse réussie (sauf 204) a la même forme :

```json
{ "success": true, "data": {}, "timestamp": "2026-12-23T09:00:00.000Z" }
```

Les erreurs ne sont **pas** enveloppées : voir la section Erreurs.

## Pagination

Les listes acceptent `page` (défaut 1) et `limit` (défaut 20, 100 au maximum) et renvoient dans `data` :

```json
{ "items": [], "total": 0, "page": 1, "limit": 20 }
```

## Filtres des chantiers

`GET /api/chantiers` accepte `statut`, `ville` (nom exact, sans tenir compte de la casse) et `chefId`.

## Formats

- Identifiants : UUID.
- Dates envoyées : `AAAA-MM-JJ` ou date-heure ISO 8601, entre 1900 et 2100.
  - Chantiers (`dateDebut`, `dateFinPrevue`) : une date-heure doit préciser son fuseau (`2027-01-15T09:00:00Z` ou `+01:00`).
  - Rapports (`date`) : le fuseau est facultatif. Envoyez-le quand même, sinon l'heure est lue dans le fuseau du serveur.
- Dates reçues : ISO 8601 en UTC.
- Un champ inconnu dans le corps est refusé (400). Dans un PATCH, n'envoyez que les champs à modifier.

## Types TypeScript

Le paquet `@solive/shared` contient les rôles, les statuts, les entités, `ApiResponse<T>` et `PaginatedResponse<T>`. Importez-les dans le front plutôt que de les recopier.
