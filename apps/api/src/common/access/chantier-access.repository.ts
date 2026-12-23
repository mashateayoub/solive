import { Injectable } from '@nestjs/common';
import type { StatutChantier } from '@solive/shared';
import { PrismaService } from '../../prisma';

export interface ChantierAccessRecord {
  id: string;
  chefId: string | null;
  statut: StatutChantier;
}

@Injectable()
export class ChantierAccessRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<ChantierAccessRecord | null> {
    return this.prisma.chantier.findUnique({
      where: { id },
      select: { id: true, chefId: true, statut: true },
    });
  }
}
