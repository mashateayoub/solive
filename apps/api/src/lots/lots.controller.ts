import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtPayload, LotTechnique, PaginatedResponse, Role } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { PaginationQueryDto } from '../common/dto';
import { ParseIdPipe } from '../common/pipes';
import { CreateLotDto, UpdateLotDto } from './dto';
import { LotsService } from './lots.service';

@ApiTags('lots')
@ApiBearerAuth()
@Controller()
export class LotsController {
  constructor(private readonly lots: LotsService) {}

  @Get('chantiers/:id/lots')
  findAll(
    @Param('id', ParseIdPipe) chantierId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<LotTechnique>> {
    return this.lots.findAll(chantierId, query, user);
  }

  @Post('chantiers/:id/lots')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  create(
    @Param('id', ParseIdPipe) chantierId: string,
    @Body() dto: CreateLotDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<LotTechnique> {
    return this.lots.create(chantierId, dto, user);
  }

  @Patch('lots/:id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateLotDto): Promise<LotTechnique> {
    return this.lots.update(id, dto);
  }

  @Delete('lots/:id')
  @Roles(Role.CONDUCTEUR, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.lots.remove(id);
  }
}
