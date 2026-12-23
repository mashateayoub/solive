import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateUserDto } from './create-user.dto';
import { ListUsersQueryDto } from './list-users-query.dto';
import { UpdateUserDto } from './update-user.dto';

const invalid = (cls: new () => object, body: object) =>
  validateSync(plainToInstance(cls, body)).map((error) => error.property);

describe('users DTOs', () => {
  it('rejects explicit null on every PATCH field', () => {
    const body = { email: null, nom: null, password: null, role: null };
    expect(invalid(UpdateUserDto, body).sort()).toEqual(['email', 'nom', 'password', 'role']);
    expect(invalid(UpdateUserDto, {})).toEqual([]);
  });

  it('normalizes the e-mail and rejects bad input', () => {
    const body = { email: ' A@Solive.MA ', nom: '  ', password: 'court', role: 'ROOT' };
    expect(plainToInstance(CreateUserDto, body).email).toBe('a@solive.ma');
    expect(invalid(CreateUserDto, body).sort()).toEqual(['nom', 'password', 'role']);
  });

  it('rejects a password over the 72 bytes bcrypt reads', () => {
    expect(invalid(UpdateUserDto, { password: 'é'.repeat(37) })).toEqual(['password']);
  });

  it('validates the role filter', () => {
    expect(invalid(ListUsersQueryDto, { role: 'ROOT' })).toEqual(['role']);
    expect(invalid(ListUsersQueryDto, {})).toEqual([]);
  });
});
