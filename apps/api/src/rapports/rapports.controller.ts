import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtPayload, PaginatedResponse, RapportJournalier, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { PaginationQueryDto } from '../common/dto';
import { ParseIdPipe } from '../common/pipes';
import { CreateRapportDto } from './dto';
import { RapportsService } from './rapports.service';

@ApiTags('rapports')
@ApiBearerAuth()
@Controller('chantiers/:id/rapports')
export class RapportsController {
  constructor(private readonly service: RapportsService) {}

  @Get()
  findAll(
    @Param('id', ParseIdPipe) chantierId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<RapportJournalier>> {
    return this.service.findAll(chantierId, query, user);
  }

  @Post()
  @Roles(Role.CHEF_CHANTIER, Role.CONDUCTEUR)
  create(
    @Param('id', ParseIdPipe) chantierId: string,
    @Body() dto: CreateRapportDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<RapportJournalier> {
    return this.service.create(chantierId, dto, user);
  }
}
