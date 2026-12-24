import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsNumber, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateLotDto {
  @ApiProperty({ example: 'Gros œuvre' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Le nom doit être un texte' })
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @MaxLength(200, { message: 'Le nom ne peut pas dépasser 200 caractères' })
  nom!: string;

  @ApiProperty({ minimum: 0, maximum: 1e12, example: 1500000 })
  @IsNumber({}, { message: 'Le budget prévu doit être un nombre' })
  @Min(0, { message: 'Le budget prévu ne peut pas être négatif' })
  @Max(1e12, { message: 'Le budget prévu ne peut pas dépasser 1000000000000' })
  budgetPrevu!: number;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, maximum: 100, default: 0 })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt({ message: "L'avancement doit être un entier" })
  @Min(0, { message: "L'avancement doit être compris entre 0 et 100" })
  @Max(100, { message: "L'avancement doit être compris entre 0 et 100" })
  avancement?: number;
}
