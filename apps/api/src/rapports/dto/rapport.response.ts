import { ApiProperty } from '@nestjs/swagger';
import { RapportJournalier } from '@solive/shared';

export class RapportResponse implements RapportJournalier {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  chantierId!: string;

  @ApiProperty({ format: 'uuid' })
  auteurId!: string;

  @ApiProperty({ format: 'date-time' })
  date!: string;

  @ApiProperty({ example: 'Ensoleillé' })
  meteo!: string;

  @ApiProperty({ example: 18 })
  effectif!: number;

  @ApiProperty({ type: String, nullable: true, example: 'Coulage de la dalle' })
  commentaire!: string | null;

  @ApiProperty({ minimum: 0, maximum: 100, description: 'Avancement constaté', example: 40 })
  avancement!: number;
}
