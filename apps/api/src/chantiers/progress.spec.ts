import { computeAvancement } from './progress';

describe('computeAvancement', () => {
  it('weights each lot by its budget', () => {
    expect(
      computeAvancement([
        { budgetPrevu: 100, avancement: 100 },
        { budgetPrevu: 300, avancement: 0 },
      ]),
    ).toBe(25);
  });

  it('rounds to 2 decimals', () => {
    expect(
      computeAvancement([
        { budgetPrevu: 1, avancement: 100 },
        { budgetPrevu: 2, avancement: 0 },
      ]),
    ).toBe(33.33);
  });

  it('is 0 without lots or without budget', () => {
    expect(computeAvancement([])).toBe(0);
    expect(computeAvancement([{ budgetPrevu: 0, avancement: 80 }])).toBe(0);
  });
});
