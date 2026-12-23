import { ArgumentMetadata, BadRequestException, Type, ValidationPipe } from '@nestjs/common';
import { ChantierQueryDto } from './chantier-query.dto';
import { CreateChantierDto } from './create-chantier.dto';
import { UpdateChantierDto } from './update-chantier.dto';

const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const run = (metatype: Type, value: object, type: ArgumentMetadata['type'] = 'body') =>
  pipe.transform(value, { type, metatype }) as Promise<unknown>;
const valid = { nom: 'Tour', ville: 'Safi', dateDebut: '2026-03-01', dateFinPrevue: '2026-09-01' };

describe('chantier DTOs', () => {
  it('accepts a valid creation', async () => {
    await expect(run(CreateChantierDto, valid)).resolves.toMatchObject(valid);
  });

  it.each([
    { nom: '   ' },
    { dateDebut: '2026-02-30' },
    { dateDebut: '2026-W10' },
    { statut: null },
    { chefId: null },
    { chefId: 'abc' },
    { avancement: 10 },
  ])('rejects creation with %p', async (patch) => {
    await expect(run(CreateChantierDto, { ...valid, ...patch })).rejects.toThrow(BadRequestException);
  });

  it('lets PATCH be partial and unassign the chef', async () => {
    await expect(run(UpdateChantierDto, {})).resolves.toBeDefined();
    await expect(run(UpdateChantierDto, { chefId: null })).resolves.toMatchObject({ chefId: null });
  });

  it.each(['nom', 'ville', 'statut', 'dateDebut', 'dateFinPrevue'])(
    'rejects an explicit null %s in PATCH',
    async (field) => {
      await expect(run(UpdateChantierDto, { [field]: null })).rejects.toThrow(BadRequestException);
    },
  );

  it('converts pagination and validates filters', async () => {
    await expect(run(ChantierQueryDto, { page: '2' }, 'query')).resolves.toMatchObject({ page: 2, limit: 20 });
    await expect(run(ChantierQueryDto, { statut: 'X' }, 'query')).rejects.toThrow(BadRequestException);
  });
});
