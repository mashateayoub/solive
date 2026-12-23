import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Role } from '@solive/shared';
import { compare } from 'bcryptjs';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

const profile = { id: 'u1', email: 'chef@solive.ma', nom: 'Chef', role: Role.CHEF_CHANTIER };
const input = {
  email: 'Chef@Solive.MA',
  nom: 'Chef',
  password: 'motdepasse1',
  role: Role.CHEF_CHANTIER,
};
const admin = { sub: 'a1', email: 'a@solive.ma', role: Role.ADMIN };
const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('x', { code, clientVersion: '6' });

describe('UsersService', () => {
  const repository = {
    findMany: jest.fn(),
    findById: jest.fn(),
    findCredentialsByEmail: jest.fn(),
    countAuthoredRecords: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const service = new UsersService(repository as unknown as UsersRepository);

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findById.mockResolvedValue(profile);
    repository.findCredentialsByEmail.mockResolvedValue(null);
    repository.countAuthoredRecords.mockResolvedValue(0);
    repository.create.mockResolvedValue(profile);
    repository.update.mockResolvedValue(profile);
  });

  it('paginates and filters by role', async () => {
    repository.findMany.mockResolvedValue({ items: [profile], total: 11 });
    await expect(service.findAll({ page: 2, limit: 10, role: Role.CHEF_CHANTIER }, admin)).resolves.toEqual(
      { items: [profile], total: 11, page: 2, limit: 10 },
    );
    expect(repository.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 10,
      role: Role.CHEF_CHANTIER,
    });
  });

  it('returns 404 for a missing user on read, update and delete', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(service.findOne('x')).rejects.toThrow(NotFoundException);
    await expect(service.update('x', { nom: 'A' })).rejects.toThrow(NotFoundException);
    await expect(service.remove('x')).rejects.toThrow(NotFoundException);
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('stores a lowercased e-mail and a bcrypt hash, never the password', async () => {
    await service.create(input);
    const [data] = repository.create.mock.calls[0] as [{ email: string; passwordHash: string }];
    expect(data.email).toBe('chef@solive.ma');
    expect(data).not.toHaveProperty('password');
    await expect(compare('motdepasse1', data.passwordHash)).resolves.toBe(true);
  });

  it('rejects a duplicate e-mail with 409, including on a race', async () => {
    repository.findCredentialsByEmail.mockResolvedValue({ ...profile, passwordHash: 'h' });
    await expect(service.create(input)).rejects.toThrow(ConflictException);
    expect(repository.create).not.toHaveBeenCalled();

    repository.findCredentialsByEmail.mockResolvedValue(null);
    repository.create.mockRejectedValue(prismaError('P2002'));
    await expect(service.create(input)).rejects.toThrow(ConflictException);
  });

  it('rejects taking another user e-mail but allows keeping its own', async () => {
    repository.findCredentialsByEmail.mockResolvedValue({ ...profile, id: 'u2' });
    await expect(service.update('u1', { email: 'x@solive.ma' })).rejects.toThrow(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();

    repository.findCredentialsByEmail.mockResolvedValue(profile);
    await expect(service.update('u1', { email: 'CHEF@solive.ma' })).resolves.toEqual(profile);
    expect(repository.update).toHaveBeenCalledWith('u1', { email: 'chef@solive.ma' }, undefined);
  });

  it('hashes a new password on update', async () => {
    await service.update('u1', { password: 'nouveaupasse' });
    const [, data] = repository.update.mock.calls[0] as [string, { passwordHash: string }];
    expect(data).not.toHaveProperty('password');
    await expect(compare('nouveaupasse', data.passwordHash)).resolves.toBe(true);
  });

  it('refuses with 409 to delete an author of reports or incidents', async () => {
    repository.countAuthoredRecords.mockResolvedValue(1);
    await expect(service.remove('u1')).rejects.toThrow(ConflictException);
    expect(repository.delete).not.toHaveBeenCalled();

    repository.countAuthoredRecords.mockResolvedValue(0);
    repository.delete.mockRejectedValue(prismaError('P2003'));
    await expect(service.remove('u1')).rejects.toThrow(ConflictException);
  });

  it('deletes a user without history', async () => {
    await expect(service.remove('u1')).resolves.toEqual({ id: 'u1' });
    expect(repository.delete).toHaveBeenCalledWith('u1', expect.any(Function));
  });

  it('shows only the chefs to a conducteur', async () => {
    repository.findMany.mockResolvedValue({ items: [], total: 0 });
    const conducteur = { ...admin, role: Role.CONDUCTEUR };
    await service.findAll({ page: 1, limit: 20 }, conducteur);
    expect(repository.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.CHEF_CHANTIER }),
    );
    await expect(
      service.findAll({ page: 1, limit: 20, role: Role.ADMIN }, conducteur),
    ).rejects.toThrow(ForbiddenException);
  });

  it('refuses with 409 to demote or delete the last admin', async () => {
    const lockAdmins = (ids: string[]) => (check: (adminIds: string[]) => void) => {
      check(ids);
      return Promise.resolve(profile);
    };
    repository.update.mockImplementation((_id, _data, check: (ids: string[]) => void) =>
      lockAdmins(['u1'])(check),
    );
    repository.delete.mockImplementation((_id, check: (ids: string[]) => void) =>
      lockAdmins(['u1'])(check),
    );
    await expect(service.update('u1', { role: Role.CONDUCTEUR })).rejects.toThrow(ConflictException);
    await expect(service.remove('u1')).rejects.toThrow(ConflictException);

    repository.delete.mockImplementation((_id, check: (ids: string[]) => void) =>
      lockAdmins(['u1', 'u2'])(check),
    );
    await expect(service.remove('u1')).resolves.toEqual({ id: 'u1' });
  });
});
