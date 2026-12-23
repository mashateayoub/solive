import { Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload, LotTechnique, PaginatedResponse } from '@solive/shared';
import { ChantierAccessService } from '../common/access';
import type { PaginationQueryDto } from '../common/dto';
import type { CreateLotDto, UpdateLotDto } from './dto';
import { LotsRepository } from './lots.repository';

@Injectable()
export class LotsService {
  constructor(
    private readonly repository: LotsRepository,
    private readonly access: ChantierAccessService,
  ) {}

  async findAll(
    chantierId: string,
    { page, limit }: PaginationQueryDto,
    user: JwtPayload,
  ): Promise<PaginatedResponse<LotTechnique>> {
    await this.access.assertAccess(chantierId, user);
    const [items, total] = await this.repository.findByChantier(chantierId, (page - 1) * limit, limit);
    return { items, total, page, limit };
  }

  async create(chantierId: string, dto: CreateLotDto, user: JwtPayload): Promise<LotTechnique> {
    await this.access.assertAccess(chantierId, user);
    return this.repository.create(chantierId, dto);
  }

  async update(id: string, dto: UpdateLotDto): Promise<LotTechnique> {
    await this.assertExists(id);
    return this.repository.update(id, dto);
  }

  async remove(id: string): Promise<void> {
    await this.assertExists(id);
    await this.repository.delete(id);
  }

  private async assertExists(id: string): Promise<void> {
    if (!(await this.repository.findById(id))) throw new NotFoundException('Lot introuvable');
  }
}
