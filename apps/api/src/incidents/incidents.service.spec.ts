import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Gravite, Role, StatutNonConformite } from '@solive/shared';
import type { ChantierAccessService } from '../common/access';
import type { IncidentsRepository } from './incidents.repository';
import { IncidentsService } from './incidents.service';

const user = { sub: 'u1', email: 'c@solive.ma', role: Role.CONDUCTEUR };
const open = {
  id: 'i1',
  chantierId: 's1',
  statut: StatutNonConformite.OUVERTE,
  clotureeLe: null,
  createdAt: new Date('2026-12-23'),
};
const sent = { ...open, createdAt: '2026-12-23T00:00:00.000Z' };
const dto = { titre: 'Garde-corps', description: 'Absent au R+2', gravite: Gravite.CRITIQUE };

function setup() {
  const repository = {
    create: jest.fn().mockResolvedValue(open),
    findPage: jest.fn().mockResolvedValue([[open], 1]),
    findById: jest.fn().mockResolvedValue(open),
    transition: jest.fn().mockResolvedValue(true),
  };
  const access = { assertAccess: jest.fn().mockResolvedValue({ id: 's1' }) };
  const service = new IncidentsService(
    repository as unknown as IncidentsRepository,
    access as unknown as ChantierAccessService,
  );
  return { service, repository, access };
}

describe('IncidentsService', () => {
  it('declares an incident with the declarant taken from the token', async () => {
    const { service, repository, access } = setup();
    await service.create('s1', dto, user);
    expect(access.assertAccess).toHaveBeenCalledWith('s1', user);
    expect(repository.create).toHaveBeenCalledWith({ ...dto, chantierId: 's1', declarantId: 'u1' });
  });

  it('paginates the incidents of a site', async () => {
    const { service, repository } = setup();
    await expect(service.findAll('s1', { page: 2, limit: 5 }, user)).resolves.toEqual({
      items: [sent],
      total: 1,
      page: 2,
      limit: 5,
    });
    expect(repository.findPage).toHaveBeenCalledWith('s1', 5, 5);
  });

  it('moves an open incident to correction', async () => {
    const { service, repository, access } = setup();
    await service.startCorrection('i1', user);
    expect(access.assertAccess).toHaveBeenCalledWith('s1', user);
    expect(repository.transition).toHaveBeenCalledWith('i1', [StatutNonConformite.OUVERTE], {
      statut: StatutNonConformite.EN_CORRECTION,
    });
  });

  it('closes an incident with the comment and the closing date', async () => {
    const { service, repository } = setup();
    await service.close('i1', { commentaire: 'Réparé' }, user);
    expect(repository.transition).toHaveBeenCalledWith(
      'i1',
      [StatutNonConformite.OUVERTE, StatutNonConformite.EN_CORRECTION],
      { statut: StatutNonConformite.CLOTUREE, commentaireCloture: 'Réparé', clotureeLe: expect.any(Date) as Date },
    );
  });

  it('answers 409 when the conditional update matches nothing', async () => {
    const { service, repository } = setup();
    repository.transition.mockResolvedValue(false);
    await expect(service.startCorrection('i1', user)).rejects.toThrow(ConflictException);
    await expect(service.close('i1', { commentaire: 'Encore' }, user)).rejects.toThrow(ConflictException);
  });

  it('answers 404 for an unknown incident', async () => {
    const { service, repository } = setup();
    repository.findById.mockResolvedValue(null);
    await expect(service.close('i1', { commentaire: 'x' }, user)).rejects.toThrow(NotFoundException);
    expect(repository.transition).not.toHaveBeenCalled();
  });

  it('writes nothing when access is refused', async () => {
    const { service, repository, access } = setup();
    access.assertAccess.mockRejectedValue(new ForbiddenException());
    await expect(service.create('s1', dto, user)).rejects.toThrow(ForbiddenException);
    await expect(service.startCorrection('i1', user)).rejects.toThrow(ForbiddenException);
    await expect(service.close('i1', { commentaire: 'x' }, user)).rejects.toThrow(ForbiddenException);
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.transition).not.toHaveBeenCalled();
  });
});
