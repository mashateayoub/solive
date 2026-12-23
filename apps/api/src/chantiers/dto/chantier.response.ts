import { ApiProperty } from '@nestjs/swagger';
import { Chantier, StatutChantier } from '@solive/shared';
import { LotResponse } from '../../lots/dto';
import { RapportResponse } from '../../rapports/dto';

export class ChantierResponse implements Chantier {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Résidence Les Oliviers' })
  nom!: string;

  @ApiProperty({ example: 'Casablanca' })
  ville!: string;

  @ApiProperty({ enum: Object.values(StatutChantier) })
  statut!: StatutChantier;

  @ApiProperty({ format: 'date-time' })
  dateDebut!: string;

  @ApiProperty({ format: 'date-time' })
  dateFinPrevue!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  chefId!: string | null;

  @ApiProperty({ description: 'Moyenne des lots pondérée par le budget', example: 34.42 })
  avancement!: number;
}

export class ChantierDetailResponse extends ChantierResponse {
  @ApiProperty({ type: [LotResponse] })
  lots!: LotResponse[];

  @ApiProperty({ type: [RapportResponse], description: 'Les 5 rapports les plus récents' })
  rapports!: RapportResponse[];
}
