import { Module } from '@nestjs/common';
import { ChantierAccessRepository } from './chantier-access.repository';
import { ChantierAccessService } from './chantier-access.service';

@Module({
  providers: [ChantierAccessRepository, ChantierAccessService],
  exports: [ChantierAccessService],
})
export class AccessModule {}
