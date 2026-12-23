import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtPayload, LotTechnique, PaginatedResponse, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { PaginationQueryDto } from '../common/dto';
import { ParseIdPipe } from '../common/pipes';
import { CreateLotDto, LotResponse, UpdateLotDto } from './dto';
import { LotsService } from './lots.service';
import {
  ApiData,
  ApiErrors,
  ApiNoBody,
  ApiPage,
  BAD_ID,
  FORBIDDEN_ROLE,
  SITE_ACCESS,
  SITE_NOT_FOUND,
  UNAUTHENTICATED,
} from '../common/swagger';

@ApiTags('lots')
@ApiBearerAuth()
@Controller()
export class LotsController {
  constructor(private readonly lots: LotsService) {}

  @Get('chantiers/:id/lots')
  @ApiPage(LotResponse)
  @ApiErrors({ 400: 'Identifiant ou paramètre invalide', 401: UNAUTHENTICATED, 403: SITE_ACCESS, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Lister les lots d’un chantier' })
  findAll(
    @Param('id', ParseIdPipe) chantierId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<LotTechnique>> {
    return this.lots.findAll(chantierId, query, user);
  }

  @Post('chantiers/:id/lots')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @ApiData(LotResponse, 201)
  @ApiErrors({ 400: 'Identifiant ou corps invalide', 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: SITE_NOT_FOUND })
  @ApiOperation({ summary: 'Ajouter un lot' })
  create(
    @Param('id', ParseIdPipe) chantierId: string,
    @Body() dto: CreateLotDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<LotTechnique> {
    return this.lots.create(chantierId, dto, user);
  }

  @Patch('lots/:id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @ApiData(LotResponse)
  @ApiErrors({ 400: 'Identifiant ou corps invalide', 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: 'Lot introuvable' })
  @ApiOperation({ summary: 'Modifier un lot' })
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateLotDto): Promise<LotTechnique> {
    return this.lots.update(id, dto);
  }

  @Delete('lots/:id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoBody()
  @ApiErrors({ 400: BAD_ID, 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: 'Lot introuvable' })
  @ApiOperation({ summary: 'Supprimer un lot' })
  remove(@Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.lots.remove(id);
  }
}
