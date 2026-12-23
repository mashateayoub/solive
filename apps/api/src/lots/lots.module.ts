import { Module } from '@nestjs/common';
import { AccessModule } from '../common/access';
import { LotsController } from './lots.controller';
import { LotsRepository } from './lots.repository';
import { LotsService } from './lots.service';

@Module({
  imports: [AccessModule],
  controllers: [LotsController],
  providers: [LotsRepository, LotsService],
})
export class LotsModule {}
