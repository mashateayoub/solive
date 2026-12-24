import { Context, createContext, data } from './context';

interface Schema {
  $ref?: string;
  type?: string;
  format?: string;
  nullable?: boolean;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  properties?: Record<string, Schema>;
  items?: Schema;
}
interface Operation {
  parameters?: { name: string; in: string; schema: Schema }[];
  requestBody?: { content: { 'application/json': { schema: Schema } } };
  responses: Record<string, { description?: string; content?: { 'application/json': { schema: Schema } } }>;
}
interface Spec {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Schema> };
}

const SCALARS = ['string', 'number', 'integer', 'boolean'];

/** Every operation with the statuses it can answer (500 aside). */
const EXPECTED: Record<string, number[]> = {
  'get /api/health': [200],
  'post /api/auth/login': [200, 400, 401, 413, 415, 429],
  'get /api/auth/me': [200, 401],
  'get /api/users': [200, 400, 401, 403],
  'post /api/users': [201, 400, 401, 403, 409, 413, 415],
  'get /api/users/{id}': [200, 400, 401, 403, 404],
  'patch /api/users/{id}': [200, 400, 401, 403, 404, 409, 413, 415],
  'delete /api/users/{id}': [200, 400, 401, 403, 404, 409],
  'get /api/chantiers': [200, 400, 401],
  'post /api/chantiers': [201, 400, 401, 403, 413, 415],
  'get /api/chantiers/{id}': [200, 400, 401, 403, 404],
  'patch /api/chantiers/{id}': [200, 400, 401, 403, 404, 413, 415],
  'delete /api/chantiers/{id}': [204, 400, 401, 403, 404],
  'get /api/chantiers/{id}/lots': [200, 400, 401, 403, 404],
  'post /api/chantiers/{id}/lots': [201, 400, 401, 403, 404, 413, 415],
  'patch /api/lots/{id}': [200, 400, 401, 403, 404, 413, 415],
  'delete /api/lots/{id}': [204, 400, 401, 403, 404],
  'get /api/chantiers/{id}/rapports': [200, 400, 401, 403, 404],
  'post /api/chantiers/{id}/rapports': [201, 400, 401, 403, 404, 409, 413, 415],
  'get /api/chantiers/{id}/incidents': [200, 400, 401, 403, 404],
  'post /api/chantiers/{id}/incidents': [201, 400, 401, 403, 404, 413, 415],
  'patch /api/incidents/{id}/en-correction': [200, 400, 401, 403, 404, 409],
  'patch /api/incidents/{id}/cloturer': [200, 400, 401, 403, 404, 409, 413, 415],
};

describe('OpenAPI contract', () => {
  let ctx: Context;
  let spec: Spec;
  beforeAll(async () => {
    ctx = await createContext();
    spec = (await ctx.http().get('/api/docs-json').expect(200)).body as Spec;
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const operations = () =>
    Object.entries(spec.paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, operation]) => ({ key: `${method} ${path}`, operation })),
    );
  const resolve = (schema: Schema): Schema =>
    schema.$ref ? spec.components.schemas[schema.$ref.split('/').pop() as string] : schema;

  it('lists every status of every operation', () => {
    const actual = Object.fromEntries(
      operations().map(({ key, operation }) => [key, Object.keys(operation.responses).map(Number).sort()]),
    );
    expect(actual).toEqual(EXPECTED);
  });

  it('gives a body schema to every response but 204, and a description to every error', () => {
    for (const { key, operation } of operations()) {
      for (const [status, response] of Object.entries(operation.responses)) {
        const schema = response.content?.['application/json'].schema;
        expect([key, status, schema !== undefined]).toEqual([key, status, status !== '204']);
        if (Number(status) >= 400) expect(response.description).toBeTruthy();
      }
    }
  });

  it('gives every request field a scalar type', () => {
    for (const { key, operation } of operations()) {
      const body = operation.requestBody?.content['application/json'].schema;
      for (const [field, schema] of Object.entries(body ? (resolve(body).properties ?? {}) : {})) {
        expect([key, field, SCALARS.includes(schema.type ?? '')]).toEqual([key, field, true]);
      }
    }
  });

  it('describes chefId and site dates as the API accepts them', () => {
    const body = (key: string): Record<string, Schema> => {
      const operation = operations().find((o) => o.key === key)?.operation as Operation;
      const schema = operation.requestBody?.content['application/json'].schema as Schema;
      return resolve(schema).properties ?? {};
    };
    const patch = body('patch /api/chantiers/{id}');
    expect(patch.chefId).toMatchObject({ type: 'string', format: 'uuid', nullable: true });

    for (const field of ['dateDebut', 'dateFinPrevue']) {
      const date = body('post /api/chantiers')[field];
      expect(date.format).toBeUndefined();
      const pattern = new RegExp(date.pattern as string);
      expect(pattern.test('2027-01-15')).toBe(true);
      expect(pattern.test('2027-01-15T09:00:00Z')).toBe(true);
      expect(pattern.test('2027-01-15T09:00:00')).toBe(false);
    }
  });

  it('declares whole numbers as integers, with their bounds', () => {
    const operation = (key: string) => operations().find((o) => o.key === key)?.operation as Operation;
    const field = (key: string, name: string): Schema => {
      const body = operation(key).requestBody?.content['application/json'].schema as Schema;
      return resolve(body).properties?.[name] as Schema;
    };
    const percent = { type: 'integer', minimum: 0, maximum: 100 };
    expect(field('post /api/chantiers/{id}/lots', 'avancement')).toMatchObject(percent);
    expect(field('patch /api/lots/{id}', 'avancement')).toMatchObject(percent);
    expect(field('post /api/chantiers/{id}/rapports', 'avancement')).toMatchObject(percent);
    expect(field('post /api/chantiers/{id}/rapports', 'effectif')).toMatchObject({
      type: 'integer',
      minimum: 0,
      maximum: 100000,
    });
    for (const { operation: { parameters } } of operations()) {
      for (const parameter of parameters ?? []) {
        if (['page', 'limit'].includes(parameter.name)) expect(parameter.schema.type).toBe('integer');
      }
    }
  });

  it('documents exactly the fields the API returns', async () => {
    const get = async (url: string) =>
      data<object>(await ctx.http().get(url).set('Authorization', ctx.auth.admin).expect(200));
    const documented = (key: string): Schema => {
      const operation = operations().find((o) => o.key === key)?.operation as Operation;
      const envelope = operation.responses['200'].content?.['application/json'].schema as Schema;
      return resolve(envelope.properties?.data as Schema);
    };
    const same = (actual: object, schema: Schema) =>
      expect(Object.keys(actual).sort()).toEqual(Object.keys(schema.properties ?? {}).sort());

    const site = ctx.chantiers.ouvert;
    await ctx.prisma.lotTechnique.create({ data: { chantierId: site, nom: 'Lot', budgetPrevu: 1 } });
    await ctx.prisma.rapportJournalier.create({
      data: { chantierId: site, auteurId: ctx.users.chef, date: new Date(), meteo: 'Beau', effectif: 1, avancement: 1 },
    });
    await ctx.prisma.nonConformite.create({
      data: { chantierId: site, declarantId: ctx.users.chef, titre: 't', description: 'd', gravite: 'FAIBLE' },
    });

    same(await get('/api/health'), documented('get /api/health'));
    same(await get('/api/auth/me'), documented('get /api/auth/me'));
    same(await get(`/api/chantiers/${site}`), documented('get /api/chantiers/{id}'));
    for (const [url, key] of [
      ['/api/users', 'get /api/users'],
      ['/api/chantiers', 'get /api/chantiers'],
      [`/api/chantiers/${site}/lots`, 'get /api/chantiers/{id}/lots'],
      [`/api/chantiers/${site}/rapports`, 'get /api/chantiers/{id}/rapports'],
      [`/api/chantiers/${site}/incidents`, 'get /api/chantiers/{id}/incidents'],
    ]) {
      const page = (await get(url)) as { items: object[] };
      const schema = documented(key);
      same(page, schema);
      same(page.items[0], resolve(schema.properties?.items.items as Schema));
    }
  });
});
