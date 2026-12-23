import { Injectable } from '@nestjs/common';
import { Role, UserProfile } from '@solive/shared';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';

export interface UserCredentials extends UserProfile {
  passwordHash: string;
}

export type NewUser = Omit<UserCredentials, 'id'>;

/** Everything but the password hash. */
const PROFILE = { id: true, email: true, nom: true, role: true } as const;

/** Receives the ids of all admins, locked until the write is committed. */
export type AdminCheck = (adminIds: string[]) => void;

async function checkAdmins(tx: Prisma.TransactionClient, check: AdminCheck): Promise<void> {
  const admins = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "User" WHERE "role" = 'ADMIN' ORDER BY "id" FOR UPDATE`;
  check(admins.map((admin) => admin.id));
}

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(query: {
    skip: number;
    take: number;
    role?: Role;
  }): Promise<{ items: UserProfile[]; total: number }> {
    const where = { role: query.role };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: PROFILE,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.take,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<UserProfile | null> {
    return this.prisma.user.findUnique({ where: { id }, select: PROFILE });
  }

  /** The only query that reads the hash: for login and e-mail uniqueness. */
  findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { ...PROFILE, passwordHash: true },
    });
  }

  async countAuthoredRecords(id: string): Promise<number> {
    const [rapports, incidents] = await this.prisma.$transaction([
      this.prisma.rapportJournalier.count({ where: { auteurId: id } }),
      this.prisma.nonConformite.count({ where: { declarantId: id } }),
    ]);
    return rapports + incidents;
  }

  create(data: NewUser): Promise<UserProfile> {
    return this.prisma.user.create({ data, select: PROFILE });
  }

  /** A user who stops being a chef is removed from their sites in the same transaction. */
  update(id: string, data: Partial<NewUser>, check?: AdminCheck): Promise<UserProfile> {
    return this.prisma.$transaction(async (tx) => {
      if (check) await checkAdmins(tx, check);
      if (data.role !== undefined && data.role !== Role.CHEF_CHANTIER) {
        await tx.chantier.updateMany({ where: { chefId: id }, data: { chefId: null } });
      }
      return tx.user.update({ where: { id }, data, select: PROFILE });
    });
  }

  async delete(id: string, check: AdminCheck): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await checkAdmins(tx, check);
      await tx.user.delete({ where: { id }, select: { id: true } });
    });
  }
}
