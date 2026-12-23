export const Role = {
  ADMIN: 'ADMIN',
  CONDUCTEUR: 'CONDUCTEUR',
  CHEF_CHANTIER: 'CHEF_CHANTIER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const StatutChantier = {
  PLANIFIE: 'PLANIFIE',
  EN_COURS: 'EN_COURS',
  SUSPENDU: 'SUSPENDU',
  TERMINE: 'TERMINE',
} as const;
export type StatutChantier = (typeof StatutChantier)[keyof typeof StatutChantier];

export const Gravite = {
  FAIBLE: 'FAIBLE',
  MOYENNE: 'MOYENNE',
  CRITIQUE: 'CRITIQUE',
} as const;
export type Gravite = (typeof Gravite)[keyof typeof Gravite];

export const StatutNonConformite = {
  OUVERTE: 'OUVERTE',
  EN_CORRECTION: 'EN_CORRECTION',
  CLOTUREE: 'CLOTUREE',
} as const;
export type StatutNonConformite = (typeof StatutNonConformite)[keyof typeof StatutNonConformite];
