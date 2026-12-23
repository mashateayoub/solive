import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/auth';
import {
  ApiData,
} from '../common/swagger';
import { HealthResponse } from './health.response';

@ApiTags('santé')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiData(HealthResponse)
  @ApiOperation({ summary: 'État du service' })
  check(): { status: 'ok'; uptime: number } {
    return { status: 'ok', uptime: process.uptime() };
  }
}
