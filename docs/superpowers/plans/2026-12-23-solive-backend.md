# Solive Backend Implementation Plan

> **For agentic workers:** executed as a swarm (the user's choice). Task 1 lays the contracts; Tasks 2-4 run in parallel, each owning its own folders; Tasks 5-6 follow.

**Goal:** Turborepo monorepo serving the Solive Part 1 API.
**Architecture:** `apps/api` (NestJS, Controller → Service → injected Repository → Prisma), `packages/shared` (contracts).
**Tech Stack:** npm workspaces, Turbo 2, NestJS 11, Prisma 6, PostgreSQL 16, Jest 29, Supertest (NestJS 12 / Prisma 8 avoided: host is Node 20).
**Spec:** `docs/superpowers/specs/2026-12-23-solive-backend-design.md` and the brief PDF.

## Global Constraints
- `"strict": true`, no `any`. Barrel `index.ts` per domain, no cycles.
- Success body `{ success: true, data, timestamp }`; lists are `{ items, total, page, limit }` (`limit` max 100, default 20).
- Password hashes never leave the repository layer in a response. JWT payload `{ sub, email, role }`.
- Business rules live in services. UUID ids, validated by `ParseIdPipe`.
- Optional DTO fields that are not nullable reject `null` with 400 (`ValidateIf(v => v !== undefined)`, not `IsOptional`).
- API port 3001, `FRONTEND_URL` default `http://localhost:3000`, Postgres on 5433.

## Review Focus
1. Login e-mail typed with capitals → still logs in.
2. `chefId` that does not exist or is not a `CHEF_CHANTIER` → 400, nothing written.
3. `dateFinPrevue` before `dateDebut`, on create or on a one-sided PATCH → 400.
4. Closing an already closed incident → 409, first comment kept.
5. Explicit `null` in a PATCH body → 400, never 500.

## Routes
| Route | Roles | Task |
|---|---|---|
| `POST /auth/login` (200), `GET /auth/me` | public / any | 2 |
| `GET,POST /users`, `GET,PATCH,DELETE /users/:id` (`?role=`) | ADMIN | 2 |
| `GET /chantiers` (`statut, ville, chefId, page, limit`), `GET /chantiers/:id` | any; CHEF scoped | 3 |
| `POST /chantiers`, `PATCH,DELETE /chantiers/:id` | COND, ADMIN | 3 |
| `GET /chantiers/:id/lots` | scoped | 3 |
| `POST /chantiers/:id/lots`, `PATCH,DELETE /lots/:id` | COND, ADMIN | 3 |
| `GET /chantiers/:id/rapports`, `.../incidents` | scoped | 4 |
| `POST /chantiers/:id/rapports`, `.../incidents` | assigned CHEF, COND | 4 |
| `PATCH /incidents/:id/en-correction` (from OUVERTE only) | assigned CHEF, COND, ADMIN | 4 |
| `PATCH /incidents/:id/cloturer` `{ commentaire }` | COND, ADMIN | 4 |
| `GET /health` | public | 1 |

## Tasks
- [ ] **1. Foundation:** monorepo, shared contracts, Prisma schema, `common/` (global JWT + roles guards, `@Public`, `@Roles`, `@CurrentUser`, interceptors, `ParseIdPipe`, `ChantierAccessService`, pagination DTO), health, `setupApp`, module stubs. Tests: guard, pipe, access.
- [ ] **2. Auth + Users:** tests first. Covers Review Focus 1; duplicate e-mail → 409; `/auth/me` for a deleted user → 401.
- [ ] **3. Chantiers + Lots:** tests first. Progress = budget-weighted mean of lots, 2 decimals, 0 without lots or budget. Detail includes lots and 5 latest reports. Covers Review Focus 2, 3, 5.
- [ ] **4. Rapports + Incidents:** tests first. TERMINE site refuses reports (409, no write). Covers Review Focus 4, 5.
- [ ] **5. Seed, e2e, docs:** users, 3 sites, lots, incidents; `test/*.e2e-spec.ts` on database `solive_test`; Swagger at `/api/docs`; README.
- [ ] **6. Review and verify:** adversarial review against BE-01..BE-11; `npm run lint test test:e2e build` green.
