# Solive backend monorepo: design

## Intent
Deliver Part 1 of the Solive brief (`brief-solive-01-backend.pdf`) as a Turborepo monorepo, so the Next.js front (Part 2) and Docker/CI (Part 3) can slot in.

## Goals / non-goals
- Goals: every requirement of the brief (BE-01..BE-11); `npm run lint|test|test:e2e|build` green from the root.
- Non-goals: front end, CI pipeline, app Dockerfile.
- Anti-goals: `any`, plaintext or returned passwords, business rules in controllers, circular barrels.

## Constraints
TypeScript strict, NestJS, class-validator, class-transformer, JWT, Jest, Supertest. npm workspaces. Node 20.

## Approaches
1. PostgreSQL + Prisma (**chosen**): relational data, runs in Docker; needs a database for e2e.
2. MongoDB + Mongoose: allowed, links managed by hand.
3. In memory: quickest, loses data, prototyping only.

## Decisions
- `apps/api` (NestJS), `packages/shared` (enums, `ApiResponse<T>`, `PaginatedResponse<T>`, domain interfaces).
- Modules: Auth, Users, Chantiers, Lots, Rapports, Incidents; Controller → Service → Repository (injected).
- Routes of brief section 7, plus: users management (ADMIN), lots CRUD, list reports and incidents, move incident to EN_CORRECTION, delete chantier.
- Site progress = budget-weighted average of lot progress.
- POST reports/incidents: assigned CHEF_CHANTIER or CONDUCTEUR only (not ADMIN).
- Seed: users, 3 sites, lots, incidents. Swagger docs.

## Left to the builder
File layout inside modules, IDs (UUID), library versions.
