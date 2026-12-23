import { ApiPropertyOptional } from '@nestjs/swagger';
import { StatutChantier } from '@solive/shared';
import { IsEnum, IsNotEmpty, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto';

export class ChantierQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: StatutChantier })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(StatutChantier, { message: 'Statut de chantier invalide' })
  statut?: StatutChantier;

  @ApiPropertyOptional({ description: 'Insensible à la casse' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: 'La ville doit être un texte' })
  @IsNotEmpty({ message: 'La ville ne peut pas être vide' })
  @MaxLength(100, { message: 'La ville ne peut pas dépasser 100 caractères' })
  ville?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Ignoré pour un chef de chantier' })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID(undefined, { message: 'chefId doit être un UUID' })
  chefId?: string;
}
