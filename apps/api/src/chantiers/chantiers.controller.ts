import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Chantier, JwtPayload, PaginatedResponse, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { ParseIdPipe } from '../common/pipes';
import { ChantierDetail, ChantiersService } from './chantiers.service';
import {
  ChantierDetailResponse,
  ChantierQueryDto,
  ChantierResponse,
  CreateChantierDto,
  UpdateChantierDto,
} from './dto';
import {
  ApiData,
  ApiErrors,
  ApiNoBody,
  ApiPage,
  BAD_ID,
  BAD_PAGE,
  FORBIDDEN_ROLE,
  SITE_ACCESS,
  SITE_NOT_FOUND,
  UNAUTHENTICATED,
} from '../common/swagger';

@ApiTags('chantiers')
@ApiBearerAuth()
@Controller('chantiers')
export class ChantiersController {
  constructor(private readonly chantiers: ChantiersService) {}

  @Get()
  @ApiPage(ChantierResponse)
  @ApiErrors({ 400: BAD_PAGE, 401: UNAUTHENTICATED })
  @ApiOperation({ summary: 'Lister les chantiers' })
  findAll(
    @Query() query: ChantierQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<Chantier>> {
    return this.chantiers.findAll(query, user);
  }

  @Get(':id')
  @ApiData(ChantierDetailResponse)
  @ApiErrors({ 400: BAD_ID, 401: UNAUTHENTICATED, 403: SITE_ACCESS, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Voir un chantier' })
  findOne(
    @Param('id', ParseIdPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<ChantierDetail> {
    return this.chantiers.findOne(id, user);
  }

  @Post()
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @ApiData(ChantierResponse, 201)
  @ApiErrors({ 400: 'Corps invalide, dates incohérentes ou chefId qui n’est pas un chef', 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE })
  @ApiOperation({ summary: 'Créer un chantier' })
  create(@Body() dto: CreateChantierDto): Promise<Chantier> {
    return this.chantiers.create(dto);
  }

  @Patch(':id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @ApiData(ChantierResponse)
  @ApiErrors({ 400: 'Identifiant ou corps invalide, dates incohérentes ou chefId qui n’est pas un chef', 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Modifier un chantier' })
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateChantierDto): Promise<Chantier> {
    return this.chantiers.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoBody()
  @ApiErrors({ 400: BAD_ID, 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Supprimer un chantier' })
  remove(@Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.chantiers.remove(id);
  }
}
