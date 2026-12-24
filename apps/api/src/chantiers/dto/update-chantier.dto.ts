import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsUUID, ValidateIf } from 'class-validator';
import { CreateChantierDto } from './create-chantier.dto';

export class UpdateChantierDto extends PartialType(OmitType(CreateChantierDto, ['chefId']), {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true, description: 'null retire le chef affecté' })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUUID(undefined, { message: 'chefId doit être un UUID' })
  chefId?: string | null;
}
