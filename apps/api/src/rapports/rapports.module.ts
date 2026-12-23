import { Module } from '@nestjs/common';
import { AccessModule } from '../common/access';
import { RapportsController } from './rapports.controller';
import { RapportsRepository } from './rapports.repository';
import { RapportsService } from './rapports.service';

@Module({
  imports: [AccessModule],
  controllers: [RapportsController],
  providers: [RapportsRepository, RapportsService],
})
export class RapportsModule {}
