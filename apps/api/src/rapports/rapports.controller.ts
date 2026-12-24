import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtPayload, PaginatedResponse, RapportJournalier, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { PaginationQueryDto } from '../common/dto';
import { ParseIdPipe } from '../common/pipes';
import { CreateRapportDto, RapportResponse } from './dto';
import { RapportsService } from './rapports.service';
import {
  ApiData,
  ApiErrors,
  ApiPage,
  SITE_ACCESS,
  SITE_NOT_FOUND,
  UNAUTHENTICATED,
} from '../common/swagger';

@ApiTags('rapports')
@ApiBearerAuth()
@Controller('chantiers/:id/rapports')
export class RapportsController {
  constructor(private readonly service: RapportsService) {}

  @Get()
  @ApiPage(RapportResponse)
  @ApiErrors({ 400: 'Identifiant ou paramètre invalide', 401: UNAUTHENTICATED, 403: SITE_ACCESS, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Lister les rapports d’un chantier' })
  findAll(
    @Param('id', ParseIdPipe) chantierId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<RapportJournalier>> {
    return this.service.findAll(chantierId, query, user);
  }

  @Post()
  @Roles(Role.CHEF_CHANTIER, Role.CONDUCTEUR)
  @ApiData(RapportResponse, 201)
  @ApiErrors({ 400: 'Identifiant ou corps invalide', 401: UNAUTHENTICATED, 403: 'Rôle insuffisant, ou chef non affecté à ce chantier', 404: SITE_NOT_FOUND, 409: 'Chantier terminé' })
  @ApiOperation({ summary: 'Saisir un rapport journalier' })
  create(
    @Param('id', ParseIdPipe) chantierId: string,
    @Body() dto: CreateRapportDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<RapportJournalier> {
    return this.service.create(chantierId, dto, user);
  }
}
