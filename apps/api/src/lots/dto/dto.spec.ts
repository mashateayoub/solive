import { BadRequestException, Type, ValidationPipe } from '@nestjs/common';
import { CreateLotDto } from './create-lot.dto';
import { UpdateLotDto } from './update-lot.dto';

const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const run = (metatype: Type, value: object) =>
  pipe.transform(value, { type: 'body', metatype }) as Promise<unknown>;
const valid = { nom: 'Plomberie', budgetPrevu: 0 };

describe('lot DTOs', () => {
  it('accepts a valid creation and a partial update', async () => {
    await expect(run(CreateLotDto, valid)).resolves.toMatchObject(valid);
    await expect(run(UpdateLotDto, { avancement: 100 })).resolves.toMatchObject({ avancement: 100 });
  });

  it.each([
    { nom: '' },
    { budgetPrevu: -1 },
    { budgetPrevu: '5' },
    { avancement: -1 },
    { avancement: 101 },
    { avancement: 1.5 },
    { avancement: null },
    { chantierId: 'x' },
  ])('rejects creation with %p', async (patch) => {
    await expect(run(CreateLotDto, { ...valid, ...patch })).rejects.toThrow(BadRequestException);
  });

  it.each(['nom', 'budgetPrevu', 'avancement'])('rejects an explicit null %s in PATCH', async (field) => {
    await expect(run(UpdateLotDto, { [field]: null })).rejects.toThrow(BadRequestException);
  });
});
