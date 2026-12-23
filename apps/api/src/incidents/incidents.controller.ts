import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtPayload, NonConformite, PaginatedResponse, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { PaginationQueryDto } from '../common/dto';
import { ParseIdPipe } from '../common/pipes';
import { CloturerIncidentDto, CreateIncidentDto, IncidentResponse } from './dto';
import { IncidentsService } from './incidents.service';
import {
  ApiData,
  ApiErrors,
  ApiPage,
  BAD_ID,
  FORBIDDEN_ROLE,
  SITE_ACCESS,
  SITE_NOT_FOUND,
  UNAUTHENTICATED,
} from '../common/swagger';

@ApiTags('incidents')
@ApiBearerAuth()
@Controller()
export class IncidentsController {
  constructor(private readonly service: IncidentsService) {}

  @Get('chantiers/:id/incidents')
  @ApiPage(IncidentResponse)
  @ApiErrors({ 400: 'Identifiant ou paramètre invalide', 401: UNAUTHENTICATED, 403: SITE_ACCESS, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Lister les non-conformités d’un chantier' })
  findAll(
    @Param('id', ParseIdPipe) chantierId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<NonConformite>> {
    return this.service.findAll(chantierId, query, user);
  }

  @Post('chantiers/:id/incidents')
  @Roles(Role.CHEF_CHANTIER, Role.CONDUCTEUR)
  @ApiData(IncidentResponse, 201)
  @ApiErrors({ 400: 'Identifiant ou corps invalide', 401: UNAUTHENTICATED, 403: 'Rôle insuffisant, ou chef non affecté à ce chantier', 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Déclarer une non-conformité' })
  create(
    @Param('id', ParseIdPipe) chantierId: string,
    @Body() dto: CreateIncidentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<NonConformite> {
    return this.service.create(chantierId, dto, user);
  }

  @Patch('incidents/:id/en-correction')
  @ApiData(IncidentResponse)
  @ApiErrors({ 400: BAD_ID, 401: UNAUTHENTICATED, 403: SITE_ACCESS, 404: 'Non-conformité introuvable', 409: 'La non-conformité n’est pas ouverte' })
  @ApiOperation({ summary: 'Passer en correction' })
  startCorrection(
    @Param('id', ParseIdPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<NonConformite> {
    return this.service.startCorrection(id, user);
  }

  @Patch('incidents/:id/cloturer')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @ApiData(IncidentResponse)
  @ApiErrors({ 400: 'Identifiant ou commentaire invalide', 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: 'Non-conformité introuvable', 409: 'Déjà clôturée' })
  @ApiOperation({ summary: 'Clôturer une non-conformité' })
  close(
    @Param('id', ParseIdPipe) id: string,
    @Body() dto: CloturerIncidentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<NonConformite> {
    return this.service.close(id, dto, user);
  }
}
