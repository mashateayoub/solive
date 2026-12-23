import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/auth';

@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check(): { status: 'ok'; uptime: number } {
    return { status: 'ok', uptime: process.uptime() };
  }
}
