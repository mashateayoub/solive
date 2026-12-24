# Rôles et règles métier

## Qui peut faire quoi

| Action | ADMIN | CONDUCTEUR | CHEF_CHANTIER |
|---|---|---|---|
| Consulter les chantiers | tous | tous | affectés |
| Créer, modifier, supprimer un chantier | oui | oui | non |
| Gérer les lots | oui | oui | non |
| Saisir un rapport | non | oui | affectés |
| Déclarer une non-conformité | non | oui | affectés |
| Passer en correction | oui | oui | affectés |
| Clôturer une non-conformité | oui | oui | non |
| Gérer les comptes | oui | non | non |
| Lister les chefs de chantier | oui | oui | non |

## Règles

- **RM-01, affectation :** un chef ne voit que ses chantiers, dans la liste comme dans le détail.
- **RM-02, gestion des chantiers :** création et modification par le conducteur ou l'administrateur. `chefId: null` retire le chef.
- **RM-03, avancement :** chaque lot va de 0 à 100 %. L'avancement d'un chantier est la moyenne des lots pondérée par le budget, 0 sans lot ou sans budget.
- **RM-04, rapports :** un chantier `TERMINE` refuse tout nouveau rapport.
- **RM-05, non-conformités :** `OUVERTE`, puis éventuellement `EN_CORRECTION`, puis `CLOTUREE` avec un commentaire obligatoire.
