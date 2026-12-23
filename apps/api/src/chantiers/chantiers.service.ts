import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  Chantier,
  JwtPayload,
  LotTechnique,
  PaginatedResponse,
  RapportJournalier,
  Role,
} from '@solive/shared';
import { ChantierAccessService } from '../common/access';
import { ChantierRecord, ChantiersRepository, RapportRecord } from './chantiers.repository';
import { assertDateRange } from './date-range';
import { ChantierQueryDto, CreateChantierDto, UpdateChantierDto } from './dto';
import { computeAvancement } from './progress';

export interface ChantierDetail extends Chantier {
  lots: LotTechnique[];
  rapports: RapportJournalier[];
}

const LATEST_RAPPORTS = 5;
const NOT_FOUND = 'Chantier introuvable';

const toChantier = ({ lots, dateDebut, dateFinPrevue, ...rest }: ChantierRecord): Chantier => ({
  ...rest,
  dateDebut: dateDebut.toISOString(),
  dateFinPrevue: dateFinPrevue.toISOString(),
  avancement: computeAvancement(lots),
});

const toRapport = ({ date, ...rest }: RapportRecord): RapportJournalier => ({
  ...rest,
  date: date.toISOString(),
});

@Injectable()
export class ChantiersService {
  constructor(
    private readonly repository: ChantiersRepository,
    private readonly access: ChantierAccessService,
  ) {}

  async findAll(query: ChantierQueryDto, user: JwtPayload): Promise<PaginatedResponse<Chantier>> {
    const { page, limit, statut, ville } = query;
    const chefId = user.role === Role.CHEF_CHANTIER ? user.sub : query.chefId;
    const [records, total] = await this.repository.findMany(
      { statut, ville, chefId },
      (page - 1) * limit,
      limit,
    );
    return { items: records.map(toChantier), total, page, limit };
  }

  async findOne(id: string, user: JwtPayload): Promise<ChantierDetail> {
    await this.access.assertAccess(id, user);
    const record = await this.getExisting(id);
    const rapports = await this.repository.findLatestRapports(id, LATEST_RAPPORTS);
    return { ...toChantier(record), lots: record.lots, rapports: rapports.map(toRapport) };
  }

  async create(dto: CreateChantierDto): Promise<Chantier> {
    const dateDebut = new Date(dto.dateDebut);
    const dateFinPrevue = new Date(dto.dateFinPrevue);
    assertDateRange(dateDebut, dateFinPrevue);
    await this.assertChef(dto.chefId);
    return toChantier(await this.repository.create({ ...dto, dateDebut, dateFinPrevue }));
  }

  async update(id: string, dto: UpdateChantierDto): Promise<Chantier> {
    await this.getExisting(id);
    await this.assertChef(dto.chefId);
    const { dateDebut, dateFinPrevue, ...rest } = dto;
    const data = {
      ...rest,
      ...(dateDebut !== undefined && { dateDebut: new Date(dateDebut) }),
      ...(dateFinPrevue !== undefined && { dateFinPrevue: new Date(dateFinPrevue) }),
    };
    const updated = await this.repository.update(id, data, (range) =>
      assertDateRange(range.dateDebut, range.dateFinPrevue),
    );
    if (!updated) throw new NotFoundException(NOT_FOUND);
    return toChantier(updated);
  }

  async remove(id: string): Promise<void> {
    await this.getExisting(id);
    await this.repository.delete(id);
  }

  private async getExisting(id: string): Promise<ChantierRecord> {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundException(NOT_FOUND);
    return record;
  }

  /** `undefined` leaves the assignment alone, `null` removes it. */
  private async assertChef(chefId: string | null | undefined): Promise<void> {
    if (chefId === undefined || chefId === null) return;
    if ((await this.repository.findUserRole(chefId)) !== Role.CHEF_CHANTIER) {
      throw new BadRequestException(
        "Le chef de chantier indiqué n'existe pas ou n'a pas le rôle CHEF_CHANTIER",
      );
    }
  }
}
