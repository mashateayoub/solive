import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role, StatutChantier } from '@solive/shared';
import { ChantierAccessRecord, ChantierAccessRepository } from './chantier-access.repository';
import { ChantierAccessService } from './chantier-access.service';

const site: ChantierAccessRecord = { id: 'c1', chefId: 'chef-1', statut: StatutChantier.EN_COURS };
const service = (found: ChantierAccessRecord | null) =>
  new ChantierAccessService({
    findById: jest.fn().mockResolvedValue(found),
  } as unknown as ChantierAccessRepository);
const user = (sub: string, role: Role) => ({ sub, role, email: 'x@solive.ma' });

describe('ChantierAccessService', () => {
  it('lets the assigned chef and a conducteur through', async () => {
    await expect(service(site).assertAccess('c1', user('chef-1', Role.CHEF_CHANTIER))).resolves.toEqual(site);
    await expect(service(site).assertAccess('c1', user('z', Role.CONDUCTEUR))).resolves.toEqual(site);
  });

  it('refuses a chef who is not assigned', async () => {
    await expect(
      service(site).assertAccess('c1', user('chef-2', Role.CHEF_CHANTIER)),
    ).rejects.toThrow(ForbiddenException);
  });

  it('reports a missing site', async () => {
    await expect(service(null).assertAccess('c1', user('z', Role.ADMIN))).rejects.toThrow(NotFoundException);
  });
});
