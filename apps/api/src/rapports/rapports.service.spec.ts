import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Role, StatutChantier } from '@solive/shared';
import type { ChantierAccessService } from '../common/access';
import type { RapportsRepository } from './rapports.repository';
import { RapportsService } from './rapports.service';

const chef = { sub: 'chef-1', email: 'c@solive.ma', role: Role.CHEF_CHANTIER };
const dto = { date: '2026-12-23', meteo: 'Ensoleillé', effectif: 12, avancement: 40 };

const stored = { id: 'r1', date: new Date('2026-12-23') };
const sent = { id: 'r1', date: '2026-12-23T00:00:00.000Z' };

function setup(statut: StatutChantier = StatutChantier.EN_COURS) {
  const repository = {
    create: jest.fn().mockResolvedValue(stored),
    findPage: jest.fn().mockResolvedValue([[stored], 21]),
  };
  const access = { assertAccess: jest.fn().mockResolvedValue({ id: 's1', chefId: 'chef-1', statut }) };
  const service = new RapportsService(
    repository as unknown as RapportsRepository,
    access as unknown as ChantierAccessService,
  );
  return { service, repository, access };
}

describe('RapportsService', () => {
  it('creates a report with the author taken from the token', async () => {
    const { service, repository, access } = setup();
    await expect(service.create('s1', dto, chef)).resolves.toEqual(sent);
    expect(access.assertAccess).toHaveBeenCalledWith('s1', chef);
    expect(repository.create).toHaveBeenCalledWith({
      ...dto,
      date: new Date('2026-12-23'),
      chantierId: 's1',
      auteurId: 'chef-1',
    });
  });

  it('refuses a report on a finished site and writes nothing', async () => {
    const { service, repository } = setup(StatutChantier.TERMINE);
    await expect(service.create('s1', dto, chef)).rejects.toThrow(ConflictException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('neither writes nor reads when access is refused', async () => {
    const { service, repository, access } = setup();
    access.assertAccess.mockRejectedValue(new ForbiddenException());
    await expect(service.create('s1', dto, chef)).rejects.toThrow(ForbiddenException);
    await expect(service.findAll('s1', { page: 1, limit: 20 }, chef)).rejects.toThrow(ForbiddenException);
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.findPage).not.toHaveBeenCalled();
  });

  it('paginates the reports of a site, even a finished one', async () => {
    const { service, repository } = setup(StatutChantier.TERMINE);
    await expect(service.findAll('s1', { page: 3, limit: 10 }, chef)).resolves.toEqual({
      items: [sent],
      total: 21,
      page: 3,
      limit: 10,
    });
    expect(repository.findPage).toHaveBeenCalledWith('s1', 20, 10);
  });
});
