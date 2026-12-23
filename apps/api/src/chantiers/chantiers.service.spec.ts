import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role, StatutChantier } from '@solive/shared';
import type { ChantierAccessService } from '../common/access';
import type { ChantierRecord, ChantiersRepository } from './chantiers.repository';
import { ChantiersService } from './chantiers.service';

const record: ChantierRecord = {
  id: 'c1',
  nom: 'Tour',
  ville: 'Safi',
  statut: StatutChantier.EN_COURS,
  dateDebut: new Date('2026-03-01'),
  dateFinPrevue: new Date('2026-09-01'),
  chefId: 'chef-1',
  lots: [{ id: 'l1', chantierId: 'c1', nom: 'Gros oeuvre', budgetPrevu: 200, avancement: 50 }],
};
const user = (role: Role, sub = 'u1') => ({ sub, role, email: 'x@solive.ma' });
const create = {
  nom: 'Tour',
  ville: 'Safi',
  dateDebut: '2026-03-01',
  dateFinPrevue: '2026-09-01',
};

const setup = () => {
  const repository = {
    findMany: jest.fn().mockResolvedValue([[record], 1]),
    findById: jest.fn().mockResolvedValue(record),
    findLatestRapports: jest.fn().mockResolvedValue([]),
    findUserRole: jest.fn().mockResolvedValue(Role.CHEF_CHANTIER),
    create: jest.fn().mockResolvedValue(record),
    update: jest.fn(
      (_id: string, data: object, check: (range: ChantierRecord) => void) => {
        check({ ...record, ...data });
        return Promise.resolve<ChantierRecord | null>(record);
      },
    ),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const access = { assertAccess: jest.fn().mockResolvedValue(record) };
  const service = new ChantiersService(
    repository as unknown as ChantiersRepository,
    access as unknown as ChantierAccessService,
  );
  return { service, repository, access };
};

describe('ChantiersService', () => {
  describe('findAll', () => {
    it('paginates, filters and computes avancement', async () => {
      const { service, repository } = setup();
      const result = await service.findAll(
        { page: 3, limit: 10, ville: 'safi', statut: StatutChantier.EN_COURS, chefId: 'other' },
        user(Role.ADMIN),
      );
      expect(repository.findMany).toHaveBeenCalledWith(
        { ville: 'safi', statut: StatutChantier.EN_COURS, chefId: 'other' },
        20,
        10,
      );
      expect(result).toMatchObject({ total: 1, page: 3, limit: 10 });
      expect(result.items[0]).toMatchObject({ avancement: 50, dateDebut: '2026-03-01T00:00:00.000Z' });
      expect(result.items[0]).not.toHaveProperty('lots');
    });

    it('scopes a chef to their own sites whatever chefId they pass', async () => {
      const { service, repository } = setup();
      await service.findAll({ page: 1, limit: 20, chefId: 'other' }, user(Role.CHEF_CHANTIER, 'chef-1'));
      expect(repository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ chefId: 'chef-1' }),
        0,
        20,
      );
    });
  });

  describe('findOne', () => {
    it('returns the site with its lots and latest reports', async () => {
      const { service, repository } = setup();
      repository.findLatestRapports.mockResolvedValue([
        {
          id: 'r1',
          chantierId: 'c1',
          auteurId: 'chef-1',
          date: new Date('2026-04-02'),
          meteo: 'Soleil',
          effectif: 4,
          commentaire: null,
          avancement: 10,
        },
      ]);
      const result = await service.findOne('c1', user(Role.ADMIN));
      expect(repository.findLatestRapports).toHaveBeenCalledWith('c1', 5);
      expect(result.avancement).toBe(50);
      expect(result.lots).toEqual(record.lots);
      expect(result.rapports[0].date).toBe('2026-04-02T00:00:00.000Z');
    });

    it('reads nothing when access is refused', async () => {
      const { service, repository, access } = setup();
      access.assertAccess.mockRejectedValue(new ForbiddenException());
      await expect(service.findOne('c1', user(Role.CHEF_CHANTIER))).rejects.toThrow(ForbiddenException);
      expect(repository.findById).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('writes a valid site', async () => {
      const { service, repository } = setup();
      await service.create({ ...create, chefId: 'chef-1' });
      expect(repository.create).toHaveBeenCalledWith({
        ...create,
        chefId: 'chef-1',
        dateDebut: new Date('2026-03-01'),
        dateFinPrevue: new Date('2026-09-01'),
      });
    });

    it.each([null, Role.CONDUCTEUR, Role.ADMIN])(
      'rejects a chefId whose role is %p and writes nothing',
      async (role) => {
        const { service, repository } = setup();
        repository.findUserRole.mockResolvedValue(role);
        await expect(service.create({ ...create, chefId: 'x' })).rejects.toThrow(BadRequestException);
        expect(repository.create).not.toHaveBeenCalled();
      },
    );

    it('rejects an inverted date range and writes nothing', async () => {
      const { service, repository } = setup();
      await expect(service.create({ ...create, dateFinPrevue: '2026-01-01' })).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it.each([{ dateDebut: '2026-10-01' }, { dateFinPrevue: '2026-02-01' }])(
      'rejects a one-sided change %p that inverts the range',
      async (dto) => {
        const { service, repository } = setup();
        await expect(service.update('c1', dto)).rejects.toThrow(BadRequestException);
        expect(repository.update).toHaveBeenCalled();
      },
    );

    it('unassigns the chef with null without looking up a user', async () => {
      const { service, repository } = setup();
      await service.update('c1', { chefId: null });
      expect(repository.findUserRole).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith('c1', { chefId: null }, expect.any(Function));
    });

    it('rejects a chefId that is not a chef', async () => {
      const { service, repository } = setup();
      repository.findUserRole.mockResolvedValue(null);
      await expect(service.update('c1', { chefId: 'x' })).rejects.toThrow(BadRequestException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('reports a missing site', async () => {
      const { service, repository } = setup();
      repository.findById.mockResolvedValue(null);
      await expect(service.update('c1', { nom: 'n' })).rejects.toThrow(NotFoundException);
    });

    it('reports a site deleted between the check and the write', async () => {
      const { service, repository } = setup();
      repository.update.mockResolvedValue(null);
      await expect(service.update('c1', { nom: 'n' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes an existing site and reports a missing one', async () => {
      const { service, repository } = setup();
      await service.remove('c1');
      expect(repository.delete).toHaveBeenCalledWith('c1');
      repository.findById.mockResolvedValue(null);
      await expect(service.remove('c2')).rejects.toThrow(NotFoundException);
    });
  });
});
