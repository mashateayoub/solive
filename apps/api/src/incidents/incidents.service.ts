import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  JwtPayload,
  NonConformite,
  PaginatedResponse,
  StatutNonConformite,
} from '@solive/shared';
import { ChantierAccessService } from '../common/access';
import type { PaginationQueryDto } from '../common/dto';
import type { CloturerIncidentDto, CreateIncidentDto } from './dto';
import { IncidentRecord, IncidentsRepository } from './incidents.repository';

const toIncident = ({ clotureeLe, createdAt, ...rest }: IncidentRecord): NonConformite => ({
  ...rest,
  clotureeLe: clotureeLe?.toISOString() ?? null,
  createdAt: createdAt.toISOString(),
});

@Injectable()
export class IncidentsService {
  constructor(
    private readonly repository: IncidentsRepository,
    private readonly access: ChantierAccessService,
  ) {}

  async create(chantierId: string, dto: CreateIncidentDto, user: JwtPayload): Promise<NonConformite> {
    await this.access.assertAccess(chantierId, user);
    const data = { ...dto, chantierId, declarantId: user.sub };
    return toIncident(await this.repository.create(data));
  }

  async findAll(
    chantierId: string,
    { page, limit }: PaginationQueryDto,
    user: JwtPayload,
  ): Promise<PaginatedResponse<NonConformite>> {
    await this.access.assertAccess(chantierId, user);
    const [items, total] = await this.repository.findPage(chantierId, (page - 1) * limit, limit);
    return { items: items.map(toIncident), total, page, limit };
  }

  startCorrection(id: string, user: JwtPayload): Promise<NonConformite> {
    return this.transition(
      id,
      user,
      [StatutNonConformite.OUVERTE],
      { statut: StatutNonConformite.EN_CORRECTION },
      'Seule une non-conformité ouverte peut passer en correction',
    );
  }

  close(id: string, { commentaire }: CloturerIncidentDto, user: JwtPayload): Promise<NonConformite> {
    return this.transition(
      id,
      user,
      [StatutNonConformite.OUVERTE, StatutNonConformite.EN_CORRECTION],
      {
        statut: StatutNonConformite.CLOTUREE,
        commentaireCloture: commentaire,
        clotureeLe: new Date(),
      },
      'Cette non-conformité est déjà clôturée',
    );
  }

  private async transition(
    id: string,
    user: JwtPayload,
    from: StatutNonConformite[],
    data: Prisma.NonConformiteUpdateManyMutationInput,
    conflict: string,
  ): Promise<NonConformite> {
    const { chantierId } = await this.findOrFail(id);
    await this.access.assertAccess(chantierId, user);
    if (!(await this.repository.transition(id, from, data))) throw new ConflictException(conflict);
    return toIncident(await this.findOrFail(id));
  }

  private async findOrFail(id: string): Promise<IncidentRecord> {
    const incident = await this.repository.findById(id);
    if (!incident) throw new NotFoundException('Non-conformité introuvable');
    return incident;
  }
}
