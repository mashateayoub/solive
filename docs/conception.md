# Solive : conception (J1)

Ces schémas décrivent l'API telle qu'elle est implémentée. Voir aussi le [backlog](backlog.md).

## 1. Cas d'utilisation

```mermaid
flowchart LR
  CHEF([Chef de chantier])
  COND([Conducteur de travaux])
  ADM([Administrateur])

  subgraph Solive
    U1(Consulter les chantiers)
    U2(Saisir un rapport journalier)
    U3(Déclarer une non-conformité)
    U4(Passer en correction)
    U5(Créer, modifier, supprimer un chantier)
    U6(Gérer les lots)
    U7(Clôturer une non-conformité)
    U8(Gérer les comptes et les rôles)
    U9(Lister les chefs de chantier)
  end

  CHEF -->|affectés seulement| U1
  CHEF -->|affectés seulement| U2
  CHEF -->|affectés seulement| U3
  CHEF -->|affectés seulement| U4
  COND --> U1
  COND --> U2
  COND --> U3
  COND --> U4
  COND --> U5
  COND --> U6
  COND --> U7
  COND --> U9
  ADM --> U1
  ADM --> U4
  ADM --> U5
  ADM --> U6
  ADM --> U7
  ADM --> U8
  ADM --> U9
```

## 2. Modèle de domaine

```mermaid
erDiagram
  USER |o--o{ CHANTIER : "est chef de"
  USER ||--o{ RAPPORT_JOURNALIER : "rédige"
  USER ||--o{ NON_CONFORMITE : "déclare"
  CHANTIER ||--o{ LOT_TECHNIQUE : "se découpe en"
  CHANTIER ||--o{ RAPPORT_JOURNALIER : "reçoit"
  CHANTIER ||--o{ NON_CONFORMITE : "concerne"

  USER {
    uuid id PK
    string email UK
    string nom
    string passwordHash
    enum role "ADMIN, CONDUCTEUR, CHEF_CHANTIER"
  }
  CHANTIER {
    uuid id PK
    string nom
    string ville
    enum statut "PLANIFIE, EN_COURS, SUSPENDU, TERMINE"
    datetime dateDebut
    datetime dateFinPrevue
    uuid chefId FK "nullable"
  }
  LOT_TECHNIQUE {
    uuid id PK
    uuid chantierId FK
    string nom
    float budgetPrevu
    int avancement "0 à 100"
  }
  RAPPORT_JOURNALIER {
    uuid id PK
    uuid chantierId FK
    uuid auteurId FK
    datetime date
    string meteo
    int effectif
    string commentaire "nullable"
    int avancement "constaté"
  }
  NON_CONFORMITE {
    uuid id PK
    uuid chantierId FK
    uuid declarantId FK
    string titre
    string description
    enum gravite "FAIBLE, MOYENNE, CRITIQUE"
    enum statut "OUVERTE, EN_CORRECTION, CLOTUREE"
    string commentaireCloture "nullable"
    datetime clotureeLe "nullable"
  }
```

Règles portées par le modèle :

- Supprimer un chantier supprime ses lots, rapports et non-conformités.
- Un utilisateur auteur d'un rapport ou d'une non-conformité ne peut pas être supprimé (409).
- L'avancement d'un chantier n'est pas stocké : c'est la moyenne des lots pondérée par le budget (0 sans lot ou sans budget). L'avancement saisi dans un rapport ne le modifie pas.

## 3. Architecture

```mermaid
flowchart TD
  Front[Front Next.js, partie 2] -->|HTTP + JWT| Guards

  subgraph api [apps/api]
    Guards[JwtAuthGuard puis RolesGuard] --> Pipes[ValidationPipe, ParseIdPipe]
    Pipes --> Ctrl[Controllers]
    Ctrl --> Svc[Services : règles métier]
    Svc --> Access[ChantierAccessService]
    Svc --> Repo[Repositories]
    Access --> Repo
    Repo --> Prisma[PrismaService]
  end

  Prisma --> DB[(PostgreSQL)]
  Shared[packages/shared : contrats] -.-> api
  Shared -.-> Front
```

Modules : `Auth`, `Users`, `Chantiers`, `Lots`, `Rapports`, `Incidents`. Transversal : `LoggingInterceptor`, `TransformResponseInterceptor`, filtre d'exceptions.

## 4. Flux principaux

### Connexion

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant C as AuthController
  participant S as AuthService
  participant R as UsersRepository
  U->>C: POST /api/auth/login
  C->>S: login(email, password)
  S->>R: findCredentialsByEmail(email en minuscules)
  R-->>S: compte et hash, ou rien
  alt identifiants invalides
    S-->>U: 401
  else identifiants valides
    S-->>U: 200 accessToken (sub, email, role) et profil
  end
```

Au-delà de 10 tentatives par minute et par IP (valeur par défaut) : 429.

### Saisie d'un rapport journalier

```mermaid
sequenceDiagram
  actor U as Chef ou conducteur
  participant G as Guards
  participant S as RapportsService
  participant A as ChantierAccessService
  participant R as RapportsRepository
  U->>G: POST /api/chantiers/:id/rapports
  Note over G: 401 sans jeton valide, 403 si le rôle est insuffisant
  G->>S: create(chantierId, dto, user) après validation du DTO (400)
  S->>A: assertAccess(chantierId, user)
  Note over A: 404 si le chantier n'existe pas, 403 si le chef n'est pas affecté
  A-->>S: chantier
  alt statut TERMINE
    S-->>U: 409, aucune écriture
  else
    S->>R: create(rapport)
    S-->>U: 201
  end
```

### Clôture d'une non-conformité

```mermaid
sequenceDiagram
  actor U as Conducteur ou admin
  participant S as IncidentsService
  participant R as IncidentsRepository
  U->>S: PATCH /api/incidents/:id/cloturer (commentaire)
  S->>R: findById(id)
  Note over S: 404 si introuvable
  S->>R: mise à jour conditionnelle (statut non clôturé)
  alt déjà clôturée
    S-->>U: 409, le premier commentaire est conservé
  else
    S-->>U: 200 CLOTUREE
  end
```

## 5. États d'une non-conformité

```mermaid
stateDiagram-v2
  [*] --> OUVERTE : déclaration
  OUVERTE --> EN_CORRECTION : chef affecté, conducteur, admin
  OUVERTE --> CLOTUREE : conducteur, admin
  EN_CORRECTION --> CLOTUREE : conducteur, admin
  CLOTUREE --> [*]
```

Le statut d'un chantier, lui, se modifie librement par PATCH (conducteur, admin) : aucune transition n'est imposée.
