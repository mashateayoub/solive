import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role, StatutChantier } from '@prisma/client';
import type { ApiResponse } from '@solive/shared';
import { hash } from 'bcryptjs';
import type { Server } from 'node:http';
import request, { Response } from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma';
import { setupApp } from '../src/setup-app';
import { testDatabaseUrl } from './database';

export const PASSWORD = 'Motdepasse1!';
export const UNKNOWN_ID = '11111111-1111-4111-8111-111111111111';

export type Account = 'admin' | 'conducteur' | 'chef' | 'autreChef';

export interface Context {
  app: INestApplication;
  prisma: PrismaService;
  http: () => ReturnType<typeof request>;
  /** `Authorization` header value per account. */
  auth: Record<Account, string>;
  users: Record<Account, string>;
  /** `ouvert` and `termine` are assigned to `chef`, `tiers` to `autreChef`. */
  chantiers: Record<'ouvert' | 'tiers' | 'termine', string>;
}

/** The `data` of a success envelope. */
export function data<T>(response: Response): T {
  return (response.body as ApiResponse<T>).data;
}

export function messages(response: Response): string {
  return [(response.body as { message: string | string[] }).message].flat().join(' | ');
}

async function resetDatabase(prisma: PrismaService): Promise<void> {
  testDatabaseUrl(); // never wipe anything but a `_test` database
  await prisma.$transaction([
    prisma.rapportJournalier.deleteMany(),
    prisma.nonConformite.deleteMany(),
    prisma.lotTechnique.deleteMany(),
    prisma.chantier.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

/** Boots the real application on an emptied database with four accounts and three sites. */
export async function createContext(): Promise<Context> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: ['log', 'error', 'warn'] });
  setupApp(app);
  await app.init();
  const prisma = app.get(PrismaService);
  await resetDatabase(prisma);
  const http = () => request(app.getHttpServer() as Server);

  const passwordHash = await hash(PASSWORD, 4);
  const account = async (key: Account, role: Role) => {
    const email = `${key.toLowerCase()}@test.ma`;
    const user = await prisma.user.create({ data: { email, nom: key, role, passwordHash } });
    const response = await http()
      .post('/api/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return { id: user.id, auth: `Bearer ${data<{ accessToken: string }>(response).accessToken}` };
  };
  const admin = await account('admin', Role.ADMIN);
  const conducteur = await account('conducteur', Role.CONDUCTEUR);
  const chef = await account('chef', Role.CHEF_CHANTIER);
  const autreChef = await account('autreChef', Role.CHEF_CHANTIER);

  const site = async (nom: string, ville: string, chefId: string, statut: StatutChantier) => {
    const created = await prisma.chantier.create({
      data: {
        nom,
        ville,
        chefId,
        statut,
        dateDebut: new Date('2026-01-01'),
        dateFinPrevue: new Date('2027-01-01'),
      },
    });
    return created.id;
  };

  return {
    app,
    prisma,
    http,
    auth: { admin: admin.auth, conducteur: conducteur.auth, chef: chef.auth, autreChef: autreChef.auth },
    users: { admin: admin.id, conducteur: conducteur.id, chef: chef.id, autreChef: autreChef.id },
    chantiers: {
      ouvert: await site('Tour A', 'Casablanca', chef.id, 'EN_COURS'),
      tiers: await site('Pont B', 'Rabat', autreChef.id, 'PLANIFIE'),
      termine: await site('Ecole C', 'Casablanca', chef.id, 'TERMINE'),
    },
  };
}
