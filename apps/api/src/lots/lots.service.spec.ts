import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@solive/shared';
import type { ChantierAccessService } from '../common/access';
import type { LotsRepository } from './lots.repository';
import { LotsService } from './lots.service';

const lot = { id: 'l1', chantierId: 'c1', nom: 'Plomberie', budgetPrevu: 10, avancement: 0 };
const user = { sub: 'u1', role: Role.CHEF_CHANTIER, email: 'x@solive.ma' };
const dto = { nom: 'Plomberie', budgetPrevu: 10 };

const setup = () => {
  const repository = {
    findByChantier: jest.fn().mockResolvedValue([[lot], 11]),
    findById: jest.fn().mockResolvedValue(lot),
    create: jest.fn().mockResolvedValue(lot),
    update: jest.fn().mockResolvedValue(lot),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const access = { assertAccess: jest.fn().mockResolvedValue({}) };
  const service = new LotsService(
    repository as unknown as LotsRepository,
    access as unknown as ChantierAccessService,
  );
  return { service, repository, access };
};

describe('LotsService', () => {
  it('lists a page of lots of an accessible site', async () => {
    const { service, repository, access } = setup();
    await expect(service.findAll('c1', { page: 2, limit: 10 }, user)).resolves.toEqual({
      items: [lot],
      total: 11,
      page: 2,
      limit: 10,
    });
    expect(access.assertAccess).toHaveBeenCalledWith('c1', user);
    expect(repository.findByChantier).toHaveBeenCalledWith('c1', 10, 10);
  });

  it('lists nothing when access is refused', async () => {
    const { service, repository, access } = setup();
    access.assertAccess.mockRejectedValue(new ForbiddenException());
    await expect(service.findAll('c1', { page: 1, limit: 20 }, user)).rejects.toThrow(ForbiddenException);
    expect(repository.findByChantier).not.toHaveBeenCalled();
  });

  it('creates a lot on the given site, and nothing on an unknown one', async () => {
    const { service, repository, access } = setup();
    await service.create('c1', dto, user);
    expect(repository.create).toHaveBeenCalledWith('c1', dto);

    repository.create.mockClear();
    access.assertAccess.mockRejectedValue(new NotFoundException());
    await expect(service.create('c2', dto, user)).rejects.toThrow(NotFoundException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('updates and deletes an existing lot', async () => {
    const { service, repository } = setup();
    await service.update('l1', { avancement: 40 });
    await service.remove('l1');
    expect(repository.update).toHaveBeenCalledWith('l1', { avancement: 40 });
    expect(repository.delete).toHaveBeenCalledWith('l1');
  });

  it('reports an unknown lot without writing', async () => {
    const { service, repository } = setup();
    repository.findById.mockResolvedValue(null);
    await expect(service.update('x', { avancement: 1 })).rejects.toThrow(NotFoundException);
    await expect(service.remove('x')).rejects.toThrow(NotFoundException);
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
