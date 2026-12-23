import { Logger } from '@nestjs/common';
import { Context, createContext, data, PASSWORD, UNKNOWN_ID } from './context';

describe('application: health, auth, roles, users, CORS, docs', () => {
  let ctx: Context;
  beforeAll(async () => {
    ctx = await createContext();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  it('BE-10: wraps success responses and logs the duration of the request', async () => {
    const log = jest.spyOn(Logger.prototype, 'log');
    const response = await ctx.http().get('/api/health').expect(200);
    expect(response.body).toEqual({
      success: true,
      data: { status: 'ok', uptime: expect.any(Number) as number },
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/) as string,
    });
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^GET \/api\/health \d+ms$/));
    log.mockRestore();
  });

  it('logs in whatever the capitals of the e-mail and never returns the hash', async () => {
    const response = await ctx
      .http()
      .post('/api/auth/login')
      .send({ email: '  CHEF@Test.MA ', password: PASSWORD })
      .expect(200);
    expect(data<{ user: object }>(response).user).toEqual({
      id: ctx.users.chef,
      email: 'chef@test.ma',
      nom: 'chef',
      role: 'CHEF_CHANTIER',
    });
    expect(response.text).not.toContain('passwordHash');
  });

  it('BE-05: rejects bad credentials, missing or forged tokens and insufficient roles', async () => {
    for (const email of ['chef@test.ma', 'nobody@test.ma']) {
      await ctx.http().post('/api/auth/login').send({ email, password: 'faux' }).expect(401);
    }
    await ctx.http().get('/api/auth/me').expect(401);
    await ctx.http().get('/api/chantiers').expect(401);
    await ctx.http().get('/api/chantiers').set('Authorization', 'Bearer abc.def.ghi').expect(401);
    await ctx.http().get('/api/users?role=ADMIN').set('Authorization', ctx.auth.conducteur).expect(403);
    await ctx.http().post('/api/chantiers').set('Authorization', ctx.auth.chef).send({}).expect(403);

    const me = await ctx.http().get('/api/auth/me').set('Authorization', ctx.auth.chef).expect(200);
    expect(data<{ id: string }>(me).id).toBe(ctx.users.chef);
  });

  it('lets the admin manage users without exposing hashes', async () => {
    const as = ctx.auth.admin;
    const body = { email: 'New@Test.ma', nom: 'Nouveau', password: PASSWORD, role: 'CHEF_CHANTIER' };
    const created = await ctx.http().post('/api/users').set('Authorization', as).send(body).expect(201);
    const { id } = data<{ id: string }>(created);
    expect(created.text).not.toContain('passwordHash');
    await ctx.http().post('/api/users').set('Authorization', as).send(body).expect(409);

    const list = await ctx.http().get('/api/users?role=CHEF_CHANTIER').set('Authorization', as).expect(200);
    expect(data<{ total: number }>(list).total).toBe(3);
    expect(list.text).not.toContain('passwordHash');

    for (const field of ['email', 'nom', 'password', 'role']) {
      await ctx.http().patch(`/api/users/${id}`).set('Authorization', as).send({ [field]: null }).expect(400);
    }

    const login = await ctx
      .http()
      .post('/api/auth/login')
      .send({ email: 'new@test.ma', password: PASSWORD })
      .expect(200);
    const token = `Bearer ${data<{ accessToken: string }>(login).accessToken}`;
    await ctx.http().delete(`/api/users/${id}`).set('Authorization', as).expect(200);
    await ctx.http().get('/api/auth/me').set('Authorization', token).expect(401);
    await ctx.http().get(`/api/users/${UNKNOWN_ID}`).set('Authorization', as).expect(404);
  });

  it('allows the front-end origin through CORS', async () => {
    const preflight = await ctx
      .http()
      .options('/api/chantiers')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'Authorization,Content-Type')
      .expect(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(preflight.headers['access-control-allow-methods']).toContain('PATCH');
    expect(preflight.headers['access-control-allow-headers']).toBe('Authorization,Content-Type');

    const other = await ctx.http().get('/api/health').set('Origin', 'http://evil.example');
    expect(other.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('serves the Swagger documentation', async () => {
    const page = await ctx.http().get('/api/docs').expect(200);
    expect(page.text).toContain('swagger-ui');
    const spec = await ctx.http().get('/api/docs-json').expect(200);
    expect(Object.keys((spec.body as { paths: object }).paths)).toEqual(
      expect.arrayContaining([
        '/api/auth/login',
        '/api/users/{id}',
        '/api/chantiers',
        '/api/lots/{id}',
        '/api/chantiers/{id}/rapports',
        '/api/incidents/{id}/cloturer',
      ]),
    );
  });
});
