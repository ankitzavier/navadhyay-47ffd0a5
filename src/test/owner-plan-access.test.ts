import { describe, it, expect } from 'vitest';
import { isSubscriptionActive } from '@/hooks/useAdminSubscription';

const now = new Date('2026-12-01T00:00:00Z');
const future = '2026-12-20T00:00:00Z';
const past = '2026-11-20T00:00:00Z';

describe('Owner Plan access', () => {
  it('trial gives access', () => expect(isSubscriptionActive({ status: 'trialing', current_period_end: future }, now)).toBe(true));
  it('canceled keeps access until end of paid month', () => expect(isSubscriptionActive({ status: 'canceled', current_period_end: future }, now)).toBe(true));
  it('canceled loses access after period ends', () => expect(isSubscriptionActive({ status: 'canceled', current_period_end: past }, now)).toBe(false));
  it('no subscription means locked', () => expect(isSubscriptionActive(null, now)).toBe(false));
});
