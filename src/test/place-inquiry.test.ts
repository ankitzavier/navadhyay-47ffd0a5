import { describe, expect, it } from 'vitest';
import { placeInquiryPath } from '@/lib/placeInquiry';
import { decodeFacilities } from '@/lib/facilities';

describe('accommodation inquiries', () => {
  it('opens private owner chat with the selected PG context', () => {
    const url = new URL(placeInquiryPath('owner-123', 'Ankit & Friends PG', 'pg', 'pg-123'), window.location.origin);
    expect(url.pathname).toBe('/student/chat-hub');
    expect(url.searchParams.get('to')).toBe('owner-123');
    expect(url.searchParams.get('prefill')).toContain('Ankit & Friends PG');
    expect(url.searchParams.get('prefill')).toContain('/student/place/pg/pg-123');
  });
  it('keeps the selected hostel context', () => {
    const url = new URL(placeInquiryPath('owner-456', 'Student Hostel', 'hostel', 'hostel-456'), window.location.origin);
    expect(url.searchParams.get('prefill')).toContain('/student/place/hostel/hostel-456');
  });
  it('decodes accommodation quantity and price without exposing encoded text', () => {
    expect(decodeFacilities(['Locker|2|150', 'WiFi'])).toEqual([{ name: 'Locker', qty: 2, price: 150 }, { name: 'WiFi', qty: 0, price: 0 }]);
  });
});