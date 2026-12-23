import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { NonConformite, StatutNonConformite } from '@solive/shared';
import { PrismaService } from '../prisma';

/** An incident as read from the database: the shared contract with real dates. */
export type IncidentRecord = Omit<NonConformite, 'clotureeLe' | 'createdAt'> & {
  clotureeLe: Date | null;
  createdAt: Date;
};

const select = {
  id: true,
  chantierId: true,
  declarantId: true,
  titre: true,
  description: true,
  gravite: true,
  statut: true,
  commentaireCloture: true,
  clotureeLe: true,
  createdAt: true,
};

@Injectable()
export class IncidentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.NonConformiteUncheckedCreateInput): Promise<IncidentRecord> {
    return this.prisma.nonConformite.create({ data, select });
  }

  findById(id: string): Promise<IncidentRecord | null> {
    return this.prisma.nonConformite.findUnique({ where: { id }, select });
  }

  /** One page of a site's incidents, newest first, with the total count. */
  findPage(chantierId: string, skip: number, take: number): Promise<[IncidentRecord[], number]> {
    const where = { chantierId };
    return this.prisma.$transaction([
      this.prisma.nonConformite.findMany({
        where,
        select,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take,
      }),
      this.prisma.nonConformite.count({ where }),
    ]);
  }

  /**
   * Updates the incident only while its status is one of `from`, in a single statement,
   * so that concurrent requests cannot both succeed. Returns false when nothing matched.
   */
  async transition(
    id: string,
    from: StatutNonConformite[],
    data: Prisma.NonConformiteUpdateManyMutationInput,
  ): Promise<boolean> {
    const { count } = await this.prisma.nonConformite.updateMany({
      where: { id, statut: { in: from } },
      data,
    });
    return count === 1;
  }
}
