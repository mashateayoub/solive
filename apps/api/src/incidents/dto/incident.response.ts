import { ApiProperty } from '@nestjs/swagger';
import { Gravite, NonConformite, StatutNonConformite } from '@solive/shared';

export class IncidentResponse implements NonConformite {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  chantierId!: string;

  @ApiProperty({ format: 'uuid' })
  declarantId!: string;

  @ApiProperty({ example: 'Garde-corps manquant' })
  titre!: string;

  @ApiProperty({ example: 'Aucune protection au niveau R+2' })
  description!: string;

  @ApiProperty({ enum: Object.values(Gravite) })
  gravite!: Gravite;

  @ApiProperty({ enum: Object.values(StatutNonConformite) })
  statut!: StatutNonConformite;

  @ApiProperty({ type: String, nullable: true })
  commentaireCloture!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  clotureeLe!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}
