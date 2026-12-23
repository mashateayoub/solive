import { ApiProperty } from '@nestjs/swagger';
import { Gravite } from '@solive/shared';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from './trim';

export class CreateIncidentDto {
  @ApiProperty({ example: 'Garde-corps manquant' })
  @Transform(trim)
  @IsString({ message: 'Le titre doit être un texte' })
  @IsNotEmpty({ message: 'Le titre est obligatoire' })
  @MaxLength(200, { message: 'Le titre ne peut pas dépasser 200 caractères' })
  titre!: string;

  @ApiProperty({ example: 'Aucun garde-corps au niveau R+2' })
  @Transform(trim)
  @IsString({ message: 'La description doit être un texte' })
  @IsNotEmpty({ message: 'La description est obligatoire' })
  @MaxLength(5000, { message: 'La description ne peut pas dépasser 5000 caractères' })
  description!: string;

  @ApiProperty({ enum: Object.values(Gravite) })
  @IsEnum(Gravite, { message: 'La gravité doit être FAIBLE, MOYENNE ou CRITIQUE' })
  gravite!: Gravite;
}
