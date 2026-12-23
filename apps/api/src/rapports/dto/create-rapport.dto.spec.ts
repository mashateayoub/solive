import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { CreateRapportDto } from './create-rapport.dto';

const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const check = (body: object) => pipe.transform(body, { type: 'body', metatype: CreateRapportDto });
const valid = { date: '2026-12-23', meteo: 'Pluie', effectif: 0, avancement: 100 };

describe('CreateRapportDto', () => {
  it('accepts a valid body, with or without comment', async () => {
    await expect(check(valid)).resolves.toEqual(valid);
    await expect(check({ ...valid, date: '2026-12-23T08:30:00.000Z', commentaire: 'RAS' })).resolves.toBeDefined();
  });

  it.each([
    { date: 'hier' },
    { date: '2026-02-30' },
    { date: '2026-W01' },
    { meteo: '   ' },
    { effectif: -1 },
    { effectif: 1.5 },
    { effectif: 3_000_000_000 },
    { avancement: 101 },
    { avancement: '50' },
    { commentaire: null },
    { auteurId: 'x' },
  ])('rejects %o', async (override) => {
    await expect(check({ ...valid, ...override })).rejects.toThrow(BadRequestException);
  });
});
