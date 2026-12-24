import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatutChantier } from '@solive/shared';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  MaxLength,
} from 'class-validator';
import { IsDateInRange } from '../../common/validators';

/** Full date, or date-time with an explicit time zone (no week or ordinal forms). */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;
const DATE_MESSAGE = '$property doit être une date ISO 8601 valide';
const DATE_HINT = 'AAAA-MM-JJ, ou date-heure ISO 8601 avec fuseau horaire';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateChantierDto {
  @ApiProperty({ example: 'Résidence Les Oliviers' })
  @Transform(trim)
  @IsString({ message: 'Le nom doit être un texte' })
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @MaxLength(200, { message: 'Le nom ne peut pas dépasser 200 caractères' })
  nom!: string;

  @ApiProperty({ example: 'Casablanca' })
  @Transform(trim)
  @IsString({ message: 'La ville doit être un texte' })
  @IsNotEmpty({ message: 'La ville est obligatoire' })
  @MaxLength(100, { message: 'La ville ne peut pas dépasser 100 caractères' })
  ville!: string;

  @ApiPropertyOptional({ enum: StatutChantier })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(StatutChantier, { message: 'Statut de chantier invalide' })
  statut?: StatutChantier;

  @ApiProperty({ pattern: ISO_DATE.source, description: DATE_HINT, example: '2027-01-15' })
  @IsDateString({ strict: true }, { message: DATE_MESSAGE })
  @Matches(ISO_DATE, { message: DATE_MESSAGE })
  @IsDateInRange()
  dateDebut!: string;

  @ApiProperty({ pattern: ISO_DATE.source, description: DATE_HINT, example: '2027-09-30' })
  @IsDateString({ strict: true }, { message: DATE_MESSAGE })
  @Matches(ISO_DATE, { message: DATE_MESSAGE })
  @IsDateInRange()
  dateFinPrevue!: string;

  @ApiPropertyOptional({ format: 'uuid', example: '3f2b8c1e-9d4a-4f6b-8a2c-1e5d7f9b0a3c' })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID(undefined, { message: 'chefId doit être un UUID' })
  chefId?: string;
}
