import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload } from '@solive/shared';
import { PrismaService } from '../../prisma';
import { AuthenticatedRequest, IS_PUBLIC_KEY } from './decorators';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('Jeton manquant');

    const sub = await this.verify(token);
    // The account may have been deleted or its role changed since the token was signed.
    const account = await this.prisma.user.findUnique({
      where: { id: sub },
      select: { id: true, email: true, role: true },
    });
    if (!account) throw new UnauthorizedException("Ce compte n'existe plus");
    request.user = { sub: account.id, email: account.email, role: account.role };
    return true;
  }

  private async verify(token: string): Promise<string> {
    try {
      return (await this.jwt.verifyAsync<JwtPayload>(token)).sub;
    } catch {
      throw new UnauthorizedException('Jeton invalide ou expiré');
    }
  }
}
