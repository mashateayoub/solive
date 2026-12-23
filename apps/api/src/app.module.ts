import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from './auth';
import { ChantiersModule } from './chantiers';
import { JwtAuthGuard, RolesGuard } from './common/auth';
import { AllExceptionsFilter } from './common/filters';
import { LoggingInterceptor, TransformResponseInterceptor } from './common/interceptors';
import { HealthController } from './health/health.controller';
import { IncidentsModule } from './incidents';
import { LotsModule } from './lots';
import { PrismaModule } from './prisma';
import { RapportsModule } from './rapports';
import { UsersModule } from './users';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN', '8h') as `${number}h`,
        },
      }),
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ChantiersModule,
    LotsModule,
    RapportsModule,
    IncidentsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformResponseInterceptor },
  ],
})
export class AppModule {}
