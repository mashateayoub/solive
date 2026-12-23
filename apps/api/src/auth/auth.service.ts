import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload, UserProfile } from '@solive/shared';
import { compare } from 'bcryptjs';
import { UsersRepository } from '../users';
import { LoginDto } from './dto';

export interface LoginResult {
  accessToken: string;
  user: UserProfile;
}

/** Compared against when the e-mail is unknown, so both failures take as long. */
const DUMMY_HASH = '$2b$10$F5FGAsQNZys9vIZvXIXp4eTkGG4upmfG2GTdtJwi6By1pDt8lXGPe';
const BAD_CREDENTIALS = 'Identifiants invalides';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: LoginDto): Promise<LoginResult> {
    const found = await this.users.findCredentialsByEmail(email.trim().toLowerCase());
    const matches = await compare(password, found?.passwordHash ?? DUMMY_HASH);
    if (!found || !matches) throw new UnauthorizedException(BAD_CREDENTIALS);

    const user: UserProfile = {
      id: found.id,
      email: found.email,
      nom: found.nom,
      role: found.role,
    };
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user };
  }

  async me(id: string): Promise<UserProfile> {
    const user = await this.users.findById(id);
    if (!user) throw new UnauthorizedException("Ce compte n'existe plus");
    return user;
  }
}
