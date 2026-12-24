# Erreurs

```json
{ "statusCode": 400, "message": ["La propriété foo n'est pas autorisée"], "error": "Bad Request" }
```

`message` est en français : une chaîne, ou un tableau pour les erreurs de validation. Chaque opération liste ses propres codes.

| Code | Signification | Réaction conseillée du front |
|---|---|---|
| 400 | Entrée invalide | Afficher les messages près du formulaire |
| 401 | Jeton absent, invalide, expiré, ou compte supprimé | Renvoyer vers la connexion |
| 403 | Rôle insuffisant ou chantier non affecté | Masquer l'action, afficher le message |
| 404 | Ressource introuvable | Revenir à la liste |
| 409 | Conflit avec l'état actuel | Afficher le message et recharger la ressource |
| 413 | Corps trop volumineux | Réduire la saisie |
| 415 | Format ou encodage du corps non pris en charge | Envoyer du JSON en UTF-8 |
| 429 | Trop de tentatives de connexion | Patienter une minute |
| 500 | Erreur inattendue du serveur | Proposer de réessayer |
