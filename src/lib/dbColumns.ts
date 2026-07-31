import { supabase } from '@/integrations/supabase/client';

/**
 * Explicit column lists — sensitive columns (library `contact_phone`, listing
 * `contact` / `address`) are revoked at the database level and must be read
 * through the owner/visibility-checked RPCs below. `select('*')` would fail
 * with a permission error, so always use these constants instead.
 */
export const LIBRARY_COLUMNS = [
  'id', 'admin_id', 'name', 'address', 'total_seats', 'pricing_model', 'hourly_rate',
  'monthly_rate', 'opening_time', 'closing_time', 'images', 'discount_info', 'created_at',
  'updated_at', 'business_type', 'google_maps_link', 'is_verified', 'logo_url', 'shifts',
  'pin_code', 'area', 'city', 'description', 'about', 'amenities', 'subjects', 'batches',
  'website', 'approval_status', 'rejection_reason', 'flagged', 'flag_reason', 'classes',
  'streams', 'open_time', 'close_time', 'is_active', 'verified_by_admin',
  'google_review_link', 'latitude', 'longitude', 'added_by_master',
].join(', ') as '*';

export const LISTING_COLUMNS = [
  'id', 'user_id', 'type', 'title', 'description', 'price', 'access_code', 'city', 'area',
  'created_at', 'image_url', 'tags', 'google_review_link', 'pin_code', 'facilities',
  'hide_address', 'hide_contact', 'approval_status', 'rejection_reason', 'flagged',
  'flag_reason', 'image_urls', 'sold_at', 'latitude', 'longitude', 'views', 'added_by_master',
].join(', ') as '*';

/**
 * Server-checked contact/address lookup for a listing. Returns nulls when the
 * seller hid the field (owner and master admin always get the real values).
 */
export async function fetchListingContact(listingId: string): Promise<{ contact: string | null; address: string | null }> {
  const { data } = await supabase.rpc('get_listing_contact' as any, { _listing_id: listingId });
  const row = Array.isArray(data) ? data[0] : data;
  return { contact: (row as any)?.contact ?? null, address: (row as any)?.address ?? null };
}
