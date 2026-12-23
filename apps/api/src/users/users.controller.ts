import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtPayload, PaginatedResponse, Role, UserProfile } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { ParseIdPipe } from '../common/pipes';
import { CreateUserDto, ListUsersQueryDto, UpdateUserDto } from './dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(Role.ADMIN, Role.CONDUCTEUR)
  findAll(
    @Query() query: ListUsersQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<UserProfile>> {
    return this.users.findAll(query, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: string): Promise<UserProfile> {
    return this.users.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateUserDto): Promise<UserProfile> {
    return this.users.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateUserDto): Promise<UserProfile> {
    return this.users.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIdPipe) id: string): Promise<{ id: string }> {
    return this.users.remove(id);
  }
}
