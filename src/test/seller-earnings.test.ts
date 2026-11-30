import { describe, it, expect } from 'vitest';
import { computeSellerEarnings } from '@/lib/sellerEarnings';

describe('computeSellerEarnings', () => {
  it('counts only sold listings as earned', () => {
    const r = computeSellerEarnings([
      { price: 200, sold_at: '2026-11-01' },
      { price: '150', sold_at: '2026-11-02' },
      { price: 300, sold_at: null },
      { price: null, sold_at: '2026-11-03' },
    ]);
    expect(r).toEqual({ earned: 350, sold: 3, active: 1, potential: 300 });
  });
});
