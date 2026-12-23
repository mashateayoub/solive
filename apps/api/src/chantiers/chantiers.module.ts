import { Module } from '@nestjs/common';
import { AccessModule } from '../common/access';
import { ChantiersController } from './chantiers.controller';
import { ChantiersRepository } from './chantiers.repository';
import { ChantiersService } from './chantiers.service';

@Module({
  imports: [AccessModule],
  controllers: [ChantiersController],
  providers: [ChantiersRepository, ChantiersService],
})
export class ChantiersModule {}
