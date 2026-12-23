/** Demo data. Safe to run again: every row has a fixed key and is upserted. */
import { PrismaClient, Role } from '@prisma/client';
import { hash } from 'bcryptjs';

const DEMO_PASSWORD = 'Solive2026!';

/** Fixed, well-formed UUIDs: `group` tells the tables apart. */
const id = (group: number, n: number): string =>
  `00000000-0000-4000-8${group}00-${String(n).padStart(12, '0')}`;

const prisma = new PrismaClient();

async function seedUsers() {
  const passwordHash = await hash(DEMO_PASSWORD, 10);
  const upsert = (n: number, email: string, nom: string, role: Role) =>
    prisma.user.upsert({
      where: { email },
      create: { id: id(0, n), email, nom, role, passwordHash },
      update: { nom, role, passwordHash },
    });
  await upsert(1, 'admin@solive.ma', 'Amina Berrada', Role.ADMIN);
  const conducteur = await upsert(2, 'conducteur@solive.ma', 'Karim Idrissi', Role.CONDUCTEUR);
  const chef1 = await upsert(3, 'chef1@solive.ma', 'Youssef Alami', Role.CHEF_CHANTIER);
  const chef2 = await upsert(4, 'chef2@solive.ma', 'Salma Tazi', Role.CHEF_CHANTIER);
  return { conducteur, chef1, chef2 };
}

async function main(): Promise<void> {
  const { conducteur, chef1, chef2 } = await seedUsers();

  const chantiers = [
    {
      id: id(1, 1),
      nom: 'Résidence Atlas (gros œuvre R+5)',
      ville: 'Casablanca',
      statut: 'EN_COURS' as const,
      dateDebut: new Date('2026-09-01'),
      dateFinPrevue: new Date('2027-10-31'),
      chefId: chef1.id,
    },
    {
      id: id(1, 2),
      nom: 'Voirie et assainissement, lotissement Al Massira',
      ville: 'Marrakech',
      statut: 'EN_COURS' as const,
      dateDebut: new Date('2026-10-15'),
      dateFinPrevue: new Date('2027-04-30'),
      chefId: chef2.id,
    },
    {
      id: id(1, 3),
      nom: 'Immeuble de bureaux Agdal',
      ville: 'Rabat',
      statut: 'TERMINE' as const,
      dateDebut: new Date('2025-03-01'),
      dateFinPrevue: new Date('2026-11-30'),
      chefId: chef1.id,
    },
  ];
  for (const data of chantiers) {
    await prisma.chantier.upsert({ where: { id: data.id }, create: data, update: data });
  }

  const lots: [chantier: number, nom: string, budgetPrevu: number, avancement: number][] = [
    [1, 'Terrassement', 800_000, 100],
    [1, 'Gros œuvre', 4_500_000, 35],
    [1, 'Électricité', 900_000, 0],
    [1, 'Plomberie', 700_000, 0],
    [2, 'Terrassement', 600_000, 70],
    [2, 'Réseaux d’assainissement', 1_200_000, 30],
    [3, 'Gros œuvre', 3_000_000, 100],
    [3, 'Second œuvre', 1_500_000, 100],
  ];
  for (const [index, [chantier, nom, budgetPrevu, avancement]] of lots.entries()) {
    const data = { id: id(2, index + 1), chantierId: id(1, chantier), nom, budgetPrevu, avancement };
    await prisma.lotTechnique.upsert({ where: { id: data.id }, create: data, update: data });
  }

  const rapports = [
    {
      id: id(3, 1),
      chantierId: id(1, 1),
      auteurId: chef1.id,
      date: new Date('2026-12-22'),
      meteo: 'Ensoleillé',
      effectif: 24,
      commentaire: 'Coulage de la dalle du R+2 terminé.',
      avancement: 33,
    },
    {
      id: id(3, 2),
      chantierId: id(1, 2),
      auteurId: chef2.id,
      date: new Date('2026-12-22'),
      meteo: 'Pluie faible',
      effectif: 11,
      commentaire: 'Pose des regards ralentie par la pluie.',
      avancement: 43,
    },
  ];
  for (const data of rapports) {
    await prisma.rapportJournalier.upsert({ where: { id: data.id }, create: data, update: data });
  }

  const incidents = [
    {
      id: id(4, 1),
      chantierId: id(1, 1),
      declarantId: chef1.id,
      titre: 'Garde-corps manquant',
      description: 'Aucun garde-corps en rive de dalle au R+2.',
      gravite: 'CRITIQUE' as const,
      statut: 'OUVERTE' as const,
      commentaireCloture: null,
      clotureeLe: null,
    },
    {
      id: id(4, 2),
      chantierId: id(1, 2),
      declarantId: chef2.id,
      titre: 'Tranchée non blindée',
      description: 'Tranchée de 1,8 m sans blindage côté est.',
      gravite: 'MOYENNE' as const,
      statut: 'EN_CORRECTION' as const,
      commentaireCloture: null,
      clotureeLe: null,
    },
    {
      id: id(4, 3),
      chantierId: id(1, 3),
      declarantId: conducteur.id,
      titre: 'Fissure sur enduit de façade',
      description: 'Microfissures sur la façade nord.',
      gravite: 'FAIBLE' as const,
      statut: 'CLOTUREE' as const,
      commentaireCloture: 'Enduit repris et réceptionné.',
      clotureeLe: new Date('2026-11-20'),
    },
  ];
  for (const data of incidents) {
    await prisma.nonConformite.upsert({ where: { id: data.id }, create: data, update: data });
  }

  console.log(`Données de démonstration prêtes (mot de passe des comptes : ${DEMO_PASSWORD})`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
