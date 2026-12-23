import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@solive/shared';
import { RolesGuard } from './roles.guard';

const context = (role?: Role): ExecutionContext =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { sub: '1', email: 'a@b.c', role } : undefined }),
    }),
  }) as unknown as ExecutionContext;

const guard = (required?: Role[]) =>
  new RolesGuard({ getAllAndOverride: () => required } as unknown as Reflector);

describe('RolesGuard', () => {
  it('lets any request through when the route names no role', () => {
    expect(guard().canActivate(context())).toBe(true);
  });

  it('accepts a listed role', () => {
    expect(guard([Role.ADMIN]).canActivate(context(Role.ADMIN))).toBe(true);
  });

  it('refuses another role or an anonymous request', () => {
    expect(() => guard([Role.ADMIN]).canActivate(context(Role.CHEF_CHANTIER))).toThrow(ForbiddenException);
    expect(() => guard([Role.ADMIN]).canActivate(context())).toThrow(ForbiddenException);
  });
});
