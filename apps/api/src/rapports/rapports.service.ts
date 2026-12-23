import { ConflictException, Injectable } from '@nestjs/common';
import {
  JwtPayload,
  PaginatedResponse,
  RapportJournalier,
  StatutChantier,
} from '@solive/shared';
import { ChantierAccessService } from '../common/access';
import type { PaginationQueryDto } from '../common/dto';
import type { CreateRapportDto } from './dto';
import { RapportRecord, RapportsRepository } from './rapports.repository';

const toRapport = ({ date, ...rest }: RapportRecord): RapportJournalier => ({
  ...rest,
  date: date.toISOString(),
});

@Injectable()
export class RapportsService {
  constructor(
    private readonly repository: RapportsRepository,
    private readonly access: ChantierAccessService,
  ) {}

  async create(chantierId: string, dto: CreateRapportDto, user: JwtPayload): Promise<RapportJournalier> {
    const chantier = await this.access.assertAccess(chantierId, user);
    if (chantier.statut === StatutChantier.TERMINE) {
      throw new ConflictException('Ce chantier est terminé : aucun rapport ne peut être ajouté');
    }
    const created = await this.repository.create({
      ...dto,
      date: new Date(dto.date),
      chantierId,
      auteurId: user.sub,
    });
    return toRapport(created);
  }

  async findAll(
    chantierId: string,
    { page, limit }: PaginationQueryDto,
    user: JwtPayload,
  ): Promise<PaginatedResponse<RapportJournalier>> {
    await this.access.assertAccess(chantierId, user);
    const [items, total] = await this.repository.findPage(chantierId, (page - 1) * limit, limit);
    return { items: items.map(toRapport), total, page, limit };
  }
}
