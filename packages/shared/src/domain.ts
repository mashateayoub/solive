import type { Gravite, Role, StatutChantier, StatutNonConformite } from './enums';

/** Shapes as they travel in JSON: dates are ISO strings. */
export interface UserProfile {
  id: string;
  email: string;
  nom: string;
  role: Role;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface Chantier {
  id: string;
  nom: string;
  ville: string;
  statut: StatutChantier;
  dateDebut: string;
  dateFinPrevue: string;
  chefId: string | null;
  /** 0-100, budget-weighted mean of the lots. */
  avancement: number;
}

export interface LotTechnique {
  id: string;
  chantierId: string;
  nom: string;
  budgetPrevu: number;
  avancement: number;
}

export interface RapportJournalier {
  id: string;
  chantierId: string;
  auteurId: string;
  date: string;
  meteo: string;
  effectif: number;
  commentaire: string | null;
  avancement: number;
}

export interface NonConformite {
  id: string;
  chantierId: string;
  declarantId: string;
  titre: string;
  description: string;
  gravite: Gravite;
  statut: StatutNonConformite;
  commentaireCloture: string | null;
  clotureeLe: string | null;
  createdAt: string;
}
