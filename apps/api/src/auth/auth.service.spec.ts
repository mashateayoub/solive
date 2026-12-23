import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@solive/shared';
import { plainToInstance } from 'class-transformer';
import { hashSync } from 'bcryptjs';
import { UsersRepository } from '../users';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

const profile = { id: 'u1', email: 'chef@solive.ma', nom: 'Chef', role: Role.CHEF_CHANTIER };
const stored = { ...profile, passwordHash: hashSync('motdepasse1', 4) };

describe('AuthService', () => {
  const users = { findCredentialsByEmail: jest.fn(), findById: jest.fn() };
  const jwt = { signAsync: jest.fn() };
  const service = new AuthService(
    users as unknown as UsersRepository,
    jwt as unknown as JwtService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    users.findCredentialsByEmail.mockResolvedValue(stored);
    jwt.signAsync.mockResolvedValue('token');
  });

  it('signs sub, email and role, and returns the profile without the hash', async () => {
    const dto = plainToInstance(LoginDto, {
      email: '  Chef@SOLIVE.ma ',
      password: 'motdepasse1',
    });
    await expect(service.login(dto)).resolves.toStrictEqual({
      accessToken: 'token',
      user: profile,
    });
    expect(users.findCredentialsByEmail).toHaveBeenCalledWith('chef@solive.ma');
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 'u1',
      email: 'chef@solive.ma',
      role: Role.CHEF_CHANTIER,
    });
  });

  it('gives the same 401 for an unknown e-mail and a wrong password', async () => {
    const wrong = service.login({ email: profile.email, password: 'faux' });
    await expect(wrong).rejects.toThrow(new UnauthorizedException('Identifiants invalides'));
    users.findCredentialsByEmail.mockResolvedValue(null);
    const unknown = service.login({ email: 'x@solive.ma', password: 'faux' });
    await expect(unknown).rejects.toThrow(new UnauthorizedException('Identifiants invalides'));
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('reads the current profile from the database', async () => {
    users.findById.mockResolvedValue(profile);
    await expect(service.me('u1')).resolves.toEqual(profile);
    expect(users.findById).toHaveBeenCalledWith('u1');
  });

  it('gives 401 when the current user no longer exists', async () => {
    users.findById.mockResolvedValue(null);
    await expect(service.me('u1')).rejects.toThrow(UnauthorizedException);
  });
});
