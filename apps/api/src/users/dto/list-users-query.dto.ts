import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@solive/shared';
import { IsEnum, ValidateIf } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto';

export class ListUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: Object.values(Role) })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(Role, { message: 'Rôle invalide' })
  role?: Role;
}
