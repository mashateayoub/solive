import { Injectable } from '@nestjs/common';
import type { LotTechnique } from '@solive/shared';
import { PrismaService } from '../prisma';

export interface LotData {
  nom: string;
  budgetPrevu: number;
  avancement?: number;
}

const select = { id: true, chantierId: true, nom: true, budgetPrevu: true, avancement: true };

@Injectable()
export class LotsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByChantier(chantierId: string, skip: number, take: number): Promise<[LotTechnique[], number]> {
    const where = { chantierId };
    return this.prisma.$transaction([
      this.prisma.lotTechnique.findMany({
        where,
        select,
        skip,
        take,
        orderBy: [{ nom: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.lotTechnique.count({ where }),
    ]);
  }

  findById(id: string): Promise<LotTechnique | null> {
    return this.prisma.lotTechnique.findUnique({ where: { id }, select });
  }

  create(chantierId: string, data: LotData): Promise<LotTechnique> {
    return this.prisma.lotTechnique.create({ data: { ...data, chantierId }, select });
  }

  update(id: string, data: Partial<LotData>): Promise<LotTechnique> {
    return this.prisma.lotTechnique.update({ where: { id }, data, select });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.lotTechnique.delete({ where: { id } });
  }
}
