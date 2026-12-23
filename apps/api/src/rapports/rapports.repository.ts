import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { RapportJournalier } from '@solive/shared';
import { PrismaService } from '../prisma';

/** A report as read from the database: the shared contract with a real date. */
export type RapportRecord = Omit<RapportJournalier, 'date'> & { date: Date };

const select = {
  id: true,
  chantierId: true,
  auteurId: true,
  date: true,
  meteo: true,
  effectif: true,
  commentaire: true,
  avancement: true,
};

@Injectable()
export class RapportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.RapportJournalierUncheckedCreateInput): Promise<RapportRecord> {
    return this.prisma.rapportJournalier.create({ data, select });
  }

  /** One page of a site's reports, newest first, with the total count. */
  findPage(chantierId: string, skip: number, take: number): Promise<[RapportRecord[], number]> {
    const where = { chantierId };
    return this.prisma.$transaction([
      this.prisma.rapportJournalier.findMany({
        where,
        select,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take,
      }),
      this.prisma.rapportJournalier.count({ where }),
    ]);
  }
}
