import type { Chantier, LotTechnique, PaginatedResponse } from '@solive/shared';
import { Context, createContext, data, messages, UNKNOWN_ID } from './context';

describe('chantiers and lots', () => {
  let ctx: Context;
  beforeAll(async () => {
    ctx = await createContext();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const valid = { nom: 'Gare', ville: 'Fès', dateDebut: '2027-01-01', dateFinPrevue: '2027-06-30' };
  const post = (path: string, body: object, as = ctx.auth.conducteur) =>
    ctx.http().post(`/api${path}`).set('Authorization', as).send(body);
  const patch = (path: string, body: object, as = ctx.auth.conducteur) =>
    ctx.http().patch(`/api${path}`).set('Authorization', as).send(body);
  const get = (path: string, as = ctx.auth.conducteur) =>
    ctx.http().get(`/api${path}`).set('Authorization', as);
  const list = async (query: string, as = ctx.auth.conducteur) =>
    data<PaginatedResponse<Chantier>>(await get(`/chantiers${query}`, as).expect(200));

  it('BE-03: accepts a valid body and rejects what is outside the contract', async () => {
    const created = await post('/chantiers', { ...valid, chefId: ctx.users.chef }).expect(201);
    expect(data<Chantier>(created)).toMatchObject({ statut: 'PLANIFIE', avancement: 0 });

    const unknown = await post('/chantiers', { ...valid, budget: 1 }).expect(400);
    expect(messages(unknown)).toBe("La propriété budget n'est pas autorisée");
    const badId = await get('/chantiers/123').expect(400);
    expect(messages(badId)).toContain('Identifiant mal formé');
    const lot = { nom: 'Lot', budgetPrevu: 10, avancement: 101 };
    await post(`/chantiers/${ctx.chantiers.ouvert}/lots`, lot).expect(400);
  });

  it('BE-04: filters, paginates and returns an empty page when nothing matches', async () => {
    const all = await list('?limit=2&page=2');
    expect(all).toMatchObject({ total: 4, page: 2, limit: 2 });
    expect(all.items).toHaveLength(2);
    expect((await list('?ville=CASABLANCA&statut=EN_COURS')).items.map((c) => c.id)).toEqual([
      ctx.chantiers.ouvert,
    ]);
    expect((await list(`?chefId=${ctx.users.autreChef}`)).total).toBe(1);
    expect(await list('?ville=Nulle%25')).toEqual({ items: [], total: 0, page: 1, limit: 20 });

    for (const query of ['?limit=101', '?page=0', '?page=1e21', '?statut=X']) {
      await get(`/chantiers${query}`).expect(400);
    }
    await get(`/chantiers/${UNKNOWN_ID}`).expect(404);
    await get(`/chantiers/${ctx.chantiers.ouvert}`, ctx.auth.admin).expect(200);
  });

  it('BE-06: limits a chef to their own sites, in the list and everywhere else', async () => {
    const mine = await list(`?chefId=${ctx.users.autreChef}`, ctx.auth.autreChef);
    expect(mine.items.map((c) => c.id)).toEqual([ctx.chantiers.tiers]);
    const asChef = await list(`?chefId=${ctx.users.autreChef}`, ctx.auth.chef);
    expect(asChef.items.map((c) => c.id)).not.toContain(ctx.chantiers.tiers);

    const { ouvert, tiers } = ctx.chantiers;
    await get(`/chantiers/${ouvert}`, ctx.auth.chef).expect(200);
    for (const path of ['', '/lots', '/rapports', '/incidents']) {
      await get(`/chantiers/${tiers}${path}`, ctx.auth.chef).expect(403);
    }
    await patch(`/chantiers/${ouvert}`, { nom: 'x' }, ctx.auth.chef).expect(403);
    await ctx.http().delete(`/api/chantiers/${ouvert}`).set('Authorization', ctx.auth.chef).expect(403);
  });

  it('BE-07: computes the budget-weighted progress from the lots', async () => {
    const path = `/chantiers/${ctx.chantiers.ouvert}`;
    const progress = async () => data<Chantier & { lots: LotTechnique[] }>(await get(path).expect(200));
    await post(`${path}/lots`, { nom: 'A', budgetPrevu: 100, avancement: 50 }).expect(201);
    const second = data<LotTechnique>(
      await post(`${path}/lots`, { nom: 'B', budgetPrevu: 300, avancement: 10 }).expect(201),
    );
    expect(second.chantierId).toBe(ctx.chantiers.ouvert);
    expect((await progress()).avancement).toBe(20);
    expect((await progress()).lots).toHaveLength(2);

    await patch(`/lots/${second.id}`, { avancement: 11 }).expect(200);
    expect((await progress()).avancement).toBe(20.75);
    await ctx.http().delete(`/api/lots/${second.id}`).set('Authorization', ctx.auth.admin).expect(204);
    expect((await progress()).avancement).toBe(50);
    await patch(`/lots/${second.id}`, { avancement: 1 }).expect(404);
    await post(`/chantiers/${UNKNOWN_ID}/lots`, { nom: 'C', budgetPrevu: 1 }).expect(404);
  });

  it('refuses a chefId that is unknown or not a chef, writing nothing', async () => {
    const before = await ctx.prisma.chantier.findMany({ orderBy: { id: 'asc' } });
    for (const chefId of [UNKNOWN_ID, ctx.users.conducteur]) {
      await post('/chantiers', { ...valid, chefId }).expect(400);
      await patch(`/chantiers/${ctx.chantiers.tiers}`, { chefId }).expect(400);
    }
    expect(await ctx.prisma.chantier.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
  });

  it('refuses an end date before the start date, on create and on a one-sided PATCH', async () => {
    await post('/chantiers', { ...valid, dateFinPrevue: '2026-12-31' }).expect(400);
    const path = `/chantiers/${ctx.chantiers.tiers}`;
    await patch(path, { dateFinPrevue: '2025-12-31' }).expect(400);
    await patch(path, { dateDebut: '2027-02-01' }).expect(400);
    await patch(path, { dateFinPrevue: '2027-03-01', statut: 'EN_COURS' }).expect(200);
  });

  it('answers 400, never 500, to an explicit null in a PATCH body', async () => {
    const path = `/chantiers/${ctx.chantiers.tiers}`;
    for (const field of ['nom', 'ville', 'statut', 'dateDebut', 'dateFinPrevue']) {
      await patch(path, { [field]: null }).expect(400);
    }
    const lot = data<LotTechnique>(
      await post(`${path}/lots`, { nom: 'L', budgetPrevu: 1 }).expect(201),
    );
    for (const field of ['nom', 'budgetPrevu', 'avancement']) {
      await patch(`/lots/${lot.id}`, { [field]: null }).expect(400);
    }
    // `chefId` is the one nullable field: null removes the assignment.
    const unassigned = await patch(path, { chefId: null }).expect(200);
    expect(data<Chantier>(unassigned).chefId).toBeNull();
  });

  it('deletes a site with its lots', async () => {
    const path = `/api/chantiers/${ctx.chantiers.tiers}`;
    await ctx.http().delete(path).set('Authorization', ctx.auth.conducteur).expect(204);
    await ctx.http().delete(path).set('Authorization', ctx.auth.conducteur).expect(404);
    expect(await ctx.prisma.lotTechnique.count({ where: { chantierId: ctx.chantiers.tiers } })).toBe(0);
  });
});
