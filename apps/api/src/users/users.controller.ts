import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtPayload, PaginatedResponse, Role, UserProfile } from '@solive/shared';
import { CurrentUser, Roles } from '../common/auth';
import { ParseIdPipe } from '../common/pipes';
import {
  CreateUserDto,
  DeletedUserResponse,
  ListUsersQueryDto,
  UpdateUserDto,
  UserResponse,
} from './dto';
import { UsersService } from './users.service';
import {
  ApiData,
  ApiErrors,
  ApiPage,
  BAD_BODY,
  BAD_ID,
  BAD_PAGE,
  FORBIDDEN_ROLE,
  UNAUTHENTICATED,
} from '../common/swagger';

@ApiTags('users')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(Role.ADMIN, Role.CONDUCTEUR)
  @ApiPage(UserResponse)
  @ApiErrors({ 400: BAD_PAGE, 401: UNAUTHENTICATED, 403: 'Rôle insuffisant, ou conducteur demandant autre chose que les chefs' })
  @ApiOperation({ summary: 'Lister les utilisateurs' })
  findAll(
    @Query() query: ListUsersQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<PaginatedResponse<UserProfile>> {
    return this.users.findAll(query, user);
  }

  @Get(':id')
  @ApiData(UserResponse)
  @ApiErrors({ 400: BAD_ID, 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: 'Utilisateur introuvable' })
  @ApiOperation({ summary: 'Voir un utilisateur' })
  findOne(@Param('id', ParseIdPipe) id: string): Promise<UserProfile> {
    return this.users.findOne(id);
  }

  @Post()
  @ApiData(UserResponse, 201)
  @ApiErrors({ 400: BAD_BODY, 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 409: 'Adresse e-mail déjà utilisée' })
  @ApiOperation({ summary: 'Créer un utilisateur' })
  create(@Body() dto: CreateUserDto): Promise<UserProfile> {
    return this.users.create(dto);
  }

  @Patch(':id')
  @ApiData(UserResponse)
  @ApiErrors({ 400: 'Identifiant ou corps invalide', 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: 'Utilisateur introuvable', 409: 'E-mail déjà utilisé, ou retrait du dernier administrateur' })
  @ApiOperation({ summary: 'Modifier un utilisateur' })
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateUserDto): Promise<UserProfile> {
    return this.users.update(id, dto);
  }

  @Delete(':id')
  @ApiData(DeletedUserResponse)
  @ApiErrors({ 400: BAD_ID, 401: UNAUTHENTICATED, 403: FORBIDDEN_ROLE, 404: 'Utilisateur introuvable', 409: 'Auteur de rapports ou de non-conformités, ou dernier administrateur' })
  @ApiOperation({ summary: 'Supprimer un utilisateur' })
  remove(@Param('id', ParseIdPipe) id: string): Promise<{ id: string }> {
    return this.users.remove(id);
  }
}
