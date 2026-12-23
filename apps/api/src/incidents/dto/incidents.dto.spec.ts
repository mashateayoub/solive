import { BadRequestException, Type, ValidationPipe } from '@nestjs/common';
import { CloturerIncidentDto } from './cloturer-incident.dto';
import { CreateIncidentDto } from './create-incident.dto';

const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const check = (metatype: Type<object>, body: object) => pipe.transform(body, { type: 'body', metatype });
const valid = { titre: 'Garde-corps', description: 'Absent', gravite: 'CRITIQUE' };

describe('Incident DTOs', () => {
  it('accepts a valid declaration', async () => {
    await expect(check(CreateIncidentDto, valid)).resolves.toEqual(valid);
  });

  it.each([{ titre: ' ' }, { description: null }, { gravite: 'HAUTE' }, { statut: 'CLOTUREE' }])(
    'rejects declaration %o',
    async (override) => {
      await expect(check(CreateIncidentDto, { ...valid, ...override })).rejects.toThrow(BadRequestException);
    },
  );

  it('trims the closing comment', async () => {
    await expect(check(CloturerIncidentDto, { commentaire: ' Réparé ' })).resolves.toEqual({
      commentaire: 'Réparé',
    });
  });

  it.each([{}, { commentaire: '' }, { commentaire: ' \n\t ' }, { commentaire: null }, { commentaire: 3 }])(
    'rejects closing body %o',
    async (body) => {
      await expect(check(CloturerIncidentDto, body)).rejects.toThrow(BadRequestException);
    },
  );
});
