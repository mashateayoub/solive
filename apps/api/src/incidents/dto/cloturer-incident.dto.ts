import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from './trim';

export class CloturerIncidentDto {
  @ApiProperty({ example: 'Garde-corps posé et vérifié' })
  @Transform(trim)
  @IsString({ message: 'Le commentaire de clôture doit être un texte' })
  @IsNotEmpty({ message: 'Le commentaire de clôture est obligatoire' })
  @MaxLength(5000, { message: 'Le commentaire de clôture ne peut pas dépasser 5000 caractères' })
  commentaire!: string;
}
