import { Injectable } from '@nestjs/common';
import type { LotTechnique, Role, StatutChantier } from '@solive/shared';
import { PrismaService } from '../prisma';

export interface ChantierData {
  nom: string;
  ville: string;
  statut?: StatutChantier;
  dateDebut: Date;
  dateFinPrevue: Date;
  chefId?: string | null;
}

export interface ChantierRecord extends Required<ChantierData> {
  id: string;
  lots: LotTechnique[];
}

export interface RapportRecord {
  id: string;
  chantierId: string;
  auteurId: string;
  date: Date;
  meteo: string;
  effectif: number;
  commentaire: string | null;
  avancement: number;
}

export type DateRange = Pick<ChantierData, 'dateDebut' | 'dateFinPrevue'>;

export interface ChantierFilters {
  statut?: StatutChantier;
  ville?: string;
  chefId?: string;
}

const select = {
  id: true,
  nom: true,
  ville: true,
  statut: true,
  dateDebut: true,
  dateFinPrevue: true,
  chefId: true,
  lots: {
    select: { id: true, chantierId: true, nom: true, budgetPrevu: true, avancement: true },
    orderBy: [{ nom: 'asc' as const }, { id: 'asc' as const }],
  },
};

@Injectable()
export class ChantiersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(
    { statut, ville, chefId }: ChantierFilters,
    skip: number,
    take: number,
  ): Promise<[ChantierRecord[], number]> {
    const where = {
      statut,
      chefId,
      // Case-insensitive equality is an ILIKE: escape its wildcards.
      ville:
        ville === undefined
          ? undefined
          : { equals: ville.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' as const },
    };
    return this.prisma.$transaction([
      this.prisma.chantier.findMany({
        where,
        select,
        skip,
        take,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.chantier.count({ where }),
    ]);
  }

  findById(id: string): Promise<ChantierRecord | null> {
    return this.prisma.chantier.findUnique({ where: { id }, select });
  }

  findLatestRapports(chantierId: string, take: number): Promise<RapportRecord[]> {
    return this.prisma.rapportJournalier.findMany({
      where: { chantierId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take,
      select: {
        id: true,
        chantierId: true,
        auteurId: true,
        date: true,
        meteo: true,
        effectif: true,
        commentaire: true,
        avancement: true,
      },
    });
  }

  async findUserRole(id: string): Promise<Role | null> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    return user?.role ?? null;
  }

  create(data: ChantierData): Promise<ChantierRecord> {
    return this.prisma.chantier.create({ data, select });
  }

  /**
   * Locks the row, hands the resulting date range to `check`, then writes, so that two
   * one-sided changes cannot both be validated against the old dates. Null when missing.
   */
  update(
    id: string,
    data: Partial<ChantierData>,
    check: (range: DateRange) => void,
  ): Promise<ChantierRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const [current] = await tx.$queryRaw<DateRange[]>`
        SELECT "dateDebut", "dateFinPrevue" FROM "Chantier" WHERE "id" = ${id} FOR UPDATE`;
      if (!current) return null;
      check({
        dateDebut: data.dateDebut ?? current.dateDebut,
        dateFinPrevue: data.dateFinPrevue ?? current.dateFinPrevue,
      });
      return tx.chantier.update({ where: { id }, data, select });
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.chantier.delete({ where: { id } });
  }
}
