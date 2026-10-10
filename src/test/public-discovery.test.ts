import { describe, expect, it } from 'vitest';
import { canOpenDiscoveryDetails, discoveryDetailPath, safeDiscoveryReturnPath } from '@/lib/publicDiscovery';

describe('public discovery account requirement', () => {
  it('requires an account for full information, not search summaries', () => {
    expect(canOpenDiscoveryDetails(false)).toBe(false);
    expect(canOpenDiscoveryDetails(true)).toBe(true);
  });
  it('keeps the selected listing as the destination after account access', () => {
    expect(discoveryDetailPath('library', 'abc-123')).toBe('/student/library/abc-123');
    expect(discoveryDetailPath('listing', 'abc-123')).toBe('/student/listings/abc-123');
    expect(discoveryDetailPath('hostel', 'abc-123')).toBe('/student/place/hostel/abc-123');
    expect(discoveryDetailPath('pg', 'abc-123')).toBe('/student/place/pg/abc-123');
  });
  it('only accepts internal discovery destinations after authentication', () => {
    expect(safeDiscoveryReturnPath('/student/library/abc-123')).toBe('/student/library/abc-123');
    expect(safeDiscoveryReturnPath('/student/place/hostel/abc-123')).toBe('/student/place/hostel/abc-123');
    expect(safeDiscoveryReturnPath('/student/listings?hostel=abc-123')).toBeNull();
    expect(safeDiscoveryReturnPath('https://example.com')).toBeNull();
    expect(safeDiscoveryReturnPath('/master-admin')).toBeNull();
  });
});