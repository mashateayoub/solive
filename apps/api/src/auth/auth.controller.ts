import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { JwtPayload, UserProfile } from '@solive/shared';
import { CurrentUser, Public } from '../common/auth';
import { AuthService, LoginResult } from './auth.service';
import { LoginDto } from './dto';
import {
  ApiData,
  ApiErrors,
  BAD_BODY,
  UNAUTHENTICATED,
} from '../common/swagger';
import { UserResponse } from '../users';
import { LoginResponse } from './dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiData(LoginResponse)
  @ApiErrors({ 400: BAD_BODY, 401: 'E-mail ou mot de passe incorrect', 429: 'Trop de tentatives de connexion' })
  @ApiOperation({ summary: 'Se connecter' })
  login(@Body() dto: LoginDto): Promise<LoginResult> {
    return this.auth.login(dto);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiData(UserResponse)
  @ApiErrors({ 401: UNAUTHENTICATED })
  @ApiOperation({ summary: 'Profil courant' })
  me(@CurrentUser() user: JwtPayload): Promise<UserProfile> {
    return this.auth.me(user.sub);
  }
}
