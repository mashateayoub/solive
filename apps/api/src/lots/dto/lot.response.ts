import { ApiProperty } from '@nestjs/swagger';
import { LotTechnique } from '@solive/shared';

export class LotResponse implements LotTechnique {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  chantierId!: string;

  @ApiProperty({ example: 'Gros œuvre' })
  nom!: string;

  @ApiProperty({ example: 1500000 })
  budgetPrevu!: number;

  @ApiProperty({ minimum: 0, maximum: 100, example: 35 })
  avancement!: number;
}
