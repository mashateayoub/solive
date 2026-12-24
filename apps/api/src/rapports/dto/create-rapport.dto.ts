import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { IsDateInRange } from '../../common/validators';

/** Full calendar date, optionally with time: the ISO 8601 forms `new Date` can read. */
const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;

export class CreateRapportDto {
  @ApiProperty({ example: '2026-12-23' })
  @IsDateString({ strict: true }, { message: 'La date doit être une date ISO 8601 valide' })
  @Matches(DATE_SHAPE, { message: 'La date doit être au format AAAA-MM-JJ, avec heure facultative' })
  @IsDateInRange({ message: 'La date doit être comprise entre 1900 et 2100' })
  date!: string;

  @ApiProperty({ example: 'Ensoleillé' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La météo doit être un texte' })
  @IsNotEmpty({ message: 'La météo est obligatoire' })
  @MaxLength(100, { message: 'La météo ne peut pas dépasser 100 caractères' })
  meteo!: string;

  @ApiProperty({ type: 'integer', example: 12, minimum: 0, maximum: 100000 })
  @IsInt({ message: "L'effectif doit être un entier" })
  @Min(0, { message: "L'effectif ne peut pas être négatif" })
  @Max(100000, { message: "L'effectif ne peut pas dépasser 100000" })
  effectif!: number;

  @ApiProperty({ type: 'integer', example: 40, minimum: 0, maximum: 100 })
  @IsInt({ message: "L'avancement doit être un entier" })
  @Min(0, { message: "L'avancement doit être compris entre 0 et 100" })
  @Max(100, { message: "L'avancement doit être compris entre 0 et 100" })
  avancement!: number;

  @ApiPropertyOptional({ example: 'Coulage de la dalle' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: 'Le commentaire doit être un texte' })
  @MaxLength(5000, { message: 'Le commentaire ne peut pas dépasser 5000 caractères' })
  commentaire?: string;
}
