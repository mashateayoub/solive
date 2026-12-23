import type { LotTechnique } from '@solive/shared';

/** Budget-weighted mean of the lots' progress, 2 decimals; 0 without lots or budget. */
export function computeAvancement(
  lots: ReadonlyArray<Pick<LotTechnique, 'budgetPrevu' | 'avancement'>>,
): number {
  const total = lots.reduce((sum, lot) => sum + lot.budgetPrevu, 0);
  if (total === 0) return 0;
  const weighted = lots.reduce((sum, lot) => sum + lot.budgetPrevu * lot.avancement, 0);
  return Math.round((weighted / total + Number.EPSILON) * 100) / 100;
}
