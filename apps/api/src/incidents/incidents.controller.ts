import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtPayload, NonConformite, PaginatedResponse, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { PaginationQueryDto } from '../common/dto';
import { ParseIdPipe } from '../common/pipes';
import { CloturerIncidentDto, CreateIncidentDto } from './dto';
import { IncidentsService } from './incidents.service';

@ApiTags('incidents')
@ApiBearerAuth()
@Controller()
export class IncidentsController {
  constructor(private readonly service: IncidentsService) {}

  @Get('chantiers/:id/incidents')
  findAll(
    @Param('id', ParseIdPipe) chantierId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<NonConformite>> {
    return this.service.findAll(chantierId, query, user);
  }

  @Post('chantiers/:id/incidents')
  @Roles(Role.CHEF_CHANTIER, Role.CONDUCTEUR)
  create(
    @Param('id', ParseIdPipe) chantierId: string,
    @Body() dto: CreateIncidentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<NonConformite> {
    return this.service.create(chantierId, dto, user);
  }

  @Patch('incidents/:id/en-correction')
  startCorrection(
    @Param('id', ParseIdPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<NonConformite> {
    return this.service.startCorrection(id, user);
  }

  @Patch('incidents/:id/cloturer')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  close(
    @Param('id', ParseIdPipe) id: string,
    @Body() dto: CloturerIncidentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<NonConformite> {
    return this.service.close(id, dto, user);
  }
}
