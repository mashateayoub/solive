import type { NonConformite, PaginatedResponse, RapportJournalier } from '@solive/shared';
import { Context, createContext, data } from './context';

describe('rapports and incidents', () => {
  let ctx: Context;
  beforeAll(async () => {
    ctx = await createContext();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const rapport = { date: '2026-12-22', meteo: 'Ensoleillé', effectif: 12, avancement: 40 };
  const incident = { titre: 'Garde-corps', description: 'Manquant au R+2', gravite: 'CRITIQUE' };
  const post = (path: string, body: object, as: string) =>
    ctx.http().post(`/api${path}`).set('Authorization', as).send(body);
  const patch = (path: string, as: string, body: object = {}) =>
    ctx.http().patch(`/api${path}`).set('Authorization', as).send(body);
  const declare = async () => {
    const path = `/chantiers/${ctx.chantiers.ouvert}/incidents`;
    return data<NonConformite>(await post(path, incident, ctx.auth.chef).expect(201));
  };
  const reload = (id: string) => ctx.prisma.nonConformite.findUniqueOrThrow({ where: { id } });

  it('BE-08: attaches a report to the open site and refuses a finished one without writing', async () => {
    const path = `/chantiers/${ctx.chantiers.ouvert}/rapports`;
    const created = await post(path, rapport, ctx.auth.chef).expect(201);
    expect(data<RapportJournalier>(created)).toMatchObject({
      chantierId: ctx.chantiers.ouvert,
      auteurId: ctx.users.chef,
    });
    expect(data<object>(created)).not.toHaveProperty('createdAt');
    await post(path, { ...rapport, date: '2026-12-23' }, ctx.auth.conducteur).expect(201);

    await post(`/chantiers/${ctx.chantiers.termine}/rapports`, rapport, ctx.auth.chef).expect(409);
    expect(
      await ctx.prisma.rapportJournalier.count({ where: { chantierId: ctx.chantiers.termine } }),
    ).toBe(0);

    const list = await ctx.http().get(`/api${path}`).set('Authorization', ctx.auth.chef).expect(200);
    const page = data<PaginatedResponse<RapportJournalier>>(list);
    expect(page.total).toBe(2);
    expect(page.items[0].date).toContain('2026-12-23');

    const detail = await ctx
      .http()
      .get(`/api/chantiers/${ctx.chantiers.ouvert}`)
      .set('Authorization', ctx.auth.chef)
      .expect(200);
    expect(data<{ rapports: unknown[] }>(detail).rapports).toHaveLength(2);
  });

  it('BE-06: refuses writes on a site the chef is not assigned to, and admin posts', async () => {
    const tiers = `/chantiers/${ctx.chantiers.tiers}`;
    await post(`${tiers}/rapports`, rapport, ctx.auth.chef).expect(403);
    await post(`${tiers}/incidents`, incident, ctx.auth.chef).expect(403);
    const ouvert = `/chantiers/${ctx.chantiers.ouvert}`;
    await post(`${ouvert}/rapports`, rapport, ctx.auth.admin).expect(403);
    await post(`${ouvert}/incidents`, incident, ctx.auth.admin).expect(403);
    expect(await ctx.prisma.rapportJournalier.count({ where: { chantierId: ctx.chantiers.tiers } })).toBe(0);
    expect(await ctx.prisma.nonConformite.count({ where: { chantierId: ctx.chantiers.tiers } })).toBe(0);
  });

  it('rejects invalid report and incident bodies', async () => {
    const ouvert = `/chantiers/${ctx.chantiers.ouvert}`;
    for (const patchBody of [{ avancement: 101 }, { effectif: -1 }, { date: '2026-02-30' }, { commentaire: null }]) {
      await post(`${ouvert}/rapports`, { ...rapport, ...patchBody }, ctx.auth.chef).expect(400);
    }
    for (const patchBody of [{ gravite: 'HAUTE' }, { titre: '  ' }, { statut: 'CLOTUREE' }]) {
      await post(`${ouvert}/incidents`, { ...incident, ...patchBody }, ctx.auth.chef).expect(400);
    }
  });

  it('BE-09: only a conducteur or admin closes, and the first comment is kept', async () => {
    const { id, chantierId, statut } = await declare();
    expect({ chantierId, statut }).toEqual({ chantierId: ctx.chantiers.ouvert, statut: 'OUVERTE' });
    const close = `/incidents/${id}/cloturer`;

    await patch(close, ctx.auth.chef, { commentaire: 'fait' }).expect(403);
    expect(await reload(id)).toMatchObject({ statut: 'OUVERTE', commentaireCloture: null });
    for (const body of [{}, { commentaire: '  ' }, { commentaire: null }]) {
      await patch(close, ctx.auth.conducteur, body).expect(400);
    }

    await patch(close, ctx.auth.conducteur, { commentaire: 'Garde-corps posé' }).expect(200);
    await patch(close, ctx.auth.admin, { commentaire: 'Autre' }).expect(409);
    await patch(`/incidents/${id}/en-correction`, ctx.auth.chef).expect(409);
    const after = await reload(id);
    expect(after).toMatchObject({ statut: 'CLOTUREE', commentaireCloture: 'Garde-corps posé' });
    expect(after.clotureeLe).toBeInstanceOf(Date);
  });

  it('moves an open incident to correction once, for the assigned chef only', async () => {
    const { id } = await declare();
    const path = `/incidents/${id}/en-correction`;
    await patch(path, ctx.auth.autreChef).expect(403);
    const moved = await patch(path, ctx.auth.chef).expect(200);
    expect(data<NonConformite>(moved).statut).toBe('EN_CORRECTION');
    await patch(path, ctx.auth.chef).expect(409);
    await patch(`/incidents/${id}/cloturer`, ctx.auth.admin, { commentaire: 'ok' }).expect(200);
  });

  it('lets only one of two simultaneous closings succeed', async () => {
    const { id } = await declare();
    const responses = await Promise.all(
      ['premier', 'second'].map((commentaire) =>
        patch(`/incidents/${id}/cloturer`, ctx.auth.conducteur, { commentaire }),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    const winner = data<NonConformite>(responses.find((r) => r.status === 200)!);
    expect((await reload(id)).commentaireCloture).toBe(winner.commentaireCloture);
  });
});
