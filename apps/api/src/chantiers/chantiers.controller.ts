import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Chantier, JwtPayload, PaginatedResponse, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { ParseIdPipe } from '../common/pipes';
import { ChantierDetail, ChantiersService } from './chantiers.service';
import { ChantierQueryDto, CreateChantierDto, UpdateChantierDto } from './dto';

@ApiTags('chantiers')
@ApiBearerAuth()
@Controller('chantiers')
export class ChantiersController {
  constructor(private readonly chantiers: ChantiersService) {}

  @Get()
  findAll(
    @Query() query: ChantierQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<Chantier>> {
    return this.chantiers.findAll(query, user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIdPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<ChantierDetail> {
    return this.chantiers.findOne(id, user);
  }

  @Post()
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  create(@Body() dto: CreateChantierDto): Promise<Chantier> {
    return this.chantiers.create(dto);
  }

  @Patch(':id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateChantierDto): Promise<Chantier> {
    return this.chantiers.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.chantiers.remove(id);
  }
}
