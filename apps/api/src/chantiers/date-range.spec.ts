import { BadRequestException } from '@nestjs/common';
import { assertDateRange } from './date-range';

describe('assertDateRange', () => {
  const debut = new Date('2026-03-01');

  it('accepts an end date on or after the start date', () => {
    expect(() => assertDateRange(debut, new Date('2026-03-01'))).not.toThrow();
    expect(() => assertDateRange(debut, new Date('2026-04-01'))).not.toThrow();
  });

  it('rejects an end date before the start date with 400', () => {
    expect(() => assertDateRange(debut, new Date('2026-02-28'))).toThrow(BadRequestException);
  });
});
