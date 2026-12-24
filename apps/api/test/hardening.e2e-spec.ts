import { Logger } from '@nestjs/common';
import type { Chantier, PaginatedResponse, UserProfile } from '@solive/shared';
import { Context, createContext, data, messages, PASSWORD } from './context';

describe('hardening', () => {
  let ctx: Context;
  beforeAll(async () => {
    ctx = await createContext();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const site = { nom: 'Gare', ville: 'Fès', dateDebut: '2027-01-01', dateFinPrevue: '2027-06-30' };
  const post = (path: string, body: object, as = ctx.auth.conducteur) =>
    ctx.http().post(`/api${path}`).set('Authorization', as).send(body);
  const patch = (path: string, body: object, as = ctx.auth.conducteur) =>
    ctx.http().patch(`/api${path}`).set('Authorization', as).send(body);
  const get = (path: string, as = ctx.auth.conducteur) =>
    ctx.http().get(`/api${path}`).set('Authorization', as);
  const remove = (path: string, as = ctx.auth.conducteur) =>
    ctx.http().delete(`/api${path}`).set('Authorization', as);
  const create = async () => data<Chantier>(await post('/chantiers', site).expect(201)).id;

  it('refuses NUL and lone surrogates in bodies and queries', async () => {
    for (const nom of ['a\u0000', '\ud800']) {
      const response = await post('/chantiers', { ...site, nom }).expect(400);
      expect(messages(response)).toBe('Le texte contient des caractères non autorisés');
    }
    await get('/chantiers?ville=%00').expect(400);
  });

  it('refuses dates outside 1900-2100 and overlong or oversized values', async () => {
    const late = '9999-12-31T23:59:59-12:00';
    const path = `/chantiers/${ctx.chantiers.ouvert}`;
    await post('/chantiers', { ...site, dateFinPrevue: late }).expect(400);
    await patch(path, { dateFinPrevue: late }).expect(400);
    const rapport = { date: late, meteo: 'Pluie', effectif: 1, avancement: 1 };
    await post(`${path}/rapports`, rapport).expect(400);
    await post(`${path}/lots`, { nom: 'L', budgetPrevu: 1e308 }).expect(400);
    await post('/chantiers', { ...site, nom: 'x'.repeat(201) }).expect(400);
  });

  it('answers framework errors in French', async () => {
    const malformed = await ctx
      .http()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);
    expect(messages(malformed)).toBe('Corps de requête JSON mal formé');
    expect(messages(await get('/nope').expect(404))).toBe('Route introuvable');
    const large = await post('/chantiers', { nom: 'x'.repeat(200_000) }).expect(413);
    expect(messages(large)).toBe('Corps de requête trop volumineux');
    const charset = await ctx
      .http()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json; charset=latin9')
      .send('{}')
      .expect(415);
    expect(messages(charset)).toBe('Format ou encodage du corps non pris en charge');
    const failure = jest
      .spyOn(ctx.prisma.chantier, 'findUnique')
      .mockRejectedValueOnce(new Error('boom'));
    const error = await get(`/chantiers/${ctx.chantiers.ouvert}`).expect(500);
    expect(messages(error)).toBe('Erreur interne du serveur');
    failure.mockRestore();
  });

  it('logs refused and unknown requests exactly once', async () => {
    const log = jest.spyOn(Logger.prototype, 'log');
    await ctx.http().get('/api/chantiers').expect(401);
    await ctx.http().get('/api/nope').expect(404);
    await ctx.http().get('/api/health').expect(200);
    for (const url of ['chantiers', 'nope', 'health']) {
      const line = new RegExp(`^GET /api/${url} \\d+ms$`);
      expect(log.mock.calls.filter(([message]) => line.test(String(message)))).toHaveLength(1);
    }
    log.mockRestore();
  });

  it('never lets concurrent one-sided PATCHes invert the date range', async () => {
    const id = await create();
    for (let trial = 0; trial < 10; trial += 1) {
      await ctx.prisma.chantier.update({
        where: { id },
        data: { dateDebut: new Date('2026-01-01'), dateFinPrevue: new Date('2026-12-31') },
      });
      const responses = await Promise.all([
        patch(`/chantiers/${id}`, { dateDebut: '2026-10-01' }),
        patch(`/chantiers/${id}`, { dateFinPrevue: '2026-03-01' }),
      ]);
      expect(responses.map((r) => r.status).sort()).toEqual([200, 400]);
    }
  });

  it('answers 204 then 404, never 500, to concurrent deletions', async () => {
    const id = await create();
    const responses = await Promise.all([1, 2, 3, 4].map(() => remove(`/chantiers/${id}`)));
    expect(responses.map((r) => r.status).sort()).toEqual([204, 404, 404, 404]);
  });

  it('lets a conducteur list the chefs only', async () => {
    const list = data<PaginatedResponse<UserProfile>>(await get('/users').expect(200));
    expect(list.items.map((u) => u.role)).toEqual(['CHEF_CHANTIER', 'CHEF_CHANTIER']);
    await get('/users?role=ADMIN').expect(403);
    await get('/users', ctx.auth.chef).expect(403);
    await get(`/users/${ctx.users.chef}`).expect(403);
  });

  it('keeps at least one admin, even when two demote each other at once', async () => {
    const self = `/users/${ctx.users.admin}`;
    await patch(self, { role: 'CONDUCTEUR' }, ctx.auth.admin).expect(409);
    await remove(self, ctx.auth.admin).expect(409);

    const second = await ctx.prisma.user.update({
      where: { id: ctx.users.conducteur },
      data: { role: 'ADMIN' },
    });
    await Promise.all([
      patch(`/users/${second.id}`, { role: 'CONDUCTEUR' }, ctx.auth.admin),
      patch(self, { role: 'CONDUCTEUR' }, ctx.auth.conducteur),
    ]);
    expect(await ctx.prisma.user.count({ where: { role: 'ADMIN' } })).toBe(1);
    await ctx.prisma.user.update({ where: { id: ctx.users.admin }, data: { role: 'ADMIN' } });
    await ctx.prisma.user.update({ where: { id: second.id }, data: { role: 'CONDUCTEUR' } });
  });

  it('applies a role change to live tokens and frees the sites of a former chef', async () => {
    const chef = `/users/${ctx.users.autreChef}`;
    await patch(chef, { role: 'CONDUCTEUR' }, ctx.auth.admin).expect(200);
    const freed = await ctx.prisma.chantier.findUniqueOrThrow({ where: { id: ctx.chantiers.tiers } });
    expect(freed.chefId).toBeNull();
    await post('/chantiers', site, ctx.auth.autreChef).expect(201);

    await patch(chef, { role: 'CHEF_CHANTIER' }, ctx.auth.admin).expect(200);
    await post('/chantiers', site, ctx.auth.autreChef).expect(403);
  });

  it('refuses the live token of a deleted user with 401', async () => {
    await remove(`/users/${ctx.users.autreChef}`, ctx.auth.admin).expect(200);
    await get('/chantiers', ctx.auth.autreChef).expect(401);
    const incident = { titre: 'T', description: 'D', gravite: 'FAIBLE' };
    const path = `/chantiers/${ctx.chantiers.ouvert}/incidents`;
    const response = await post(path, incident, ctx.auth.autreChef).expect(401);
    expect(messages(response)).toBe("Ce compte n'existe plus");
  });

  it('throttles repeated logins', async () => {
    const attempt = () =>
      ctx.http().post('/api/auth/login').send({ email: 'chef@test.ma', password: PASSWORD });
    let response = await attempt();
    for (let i = 0; i < 10 && response.status === 200; i += 1) response = await attempt();
    expect(response.status).toBe(429);
    expect(messages(response)).toContain('Trop de tentatives');
  });
});
