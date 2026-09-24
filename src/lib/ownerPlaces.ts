import { supabase } from '@/integrations/supabase/client';

export type PlaceKind = 'library' | 'hostel' | 'pg';

export interface OwnerPlace {
  id: string;
  kind: PlaceKind;
  name: string;
  address: string | null;
  city: string | null;
  pin_code?: string | null;
  price: number | null;
  images: string[];
  amenities: string[];
  is_active: boolean;
  views: number;
  opening_time?: string | null;
  closing_time?: string | null;
  description?: string | null;
  total_seats?: number | null;
}

export const KIND_LABEL: Record<PlaceKind, string> = { library: 'Library', hostel: 'Hostel', pg: 'PG' };

export async function fetchOwnerPlaces(userId: string): Promise<OwnerPlace[]> {
  const db = supabase as any;
  const [libs, hostels, pgs] = await Promise.all([
    db.from('libraries')
      .select('id, name, address, city, pin_code, monthly_rate, images, amenities, is_active, views, opening_time, closing_time, description, total_seats, business_type')
      .eq('admin_id', userId),
    db.from('hostels').select('id, name, address, city, rent, images, amenities, is_active, views').eq('owner_id', userId),
    db.from('pgs').select('id, name, address, city, rent, images, amenities, is_active, views').eq('owner_id', userId),
  ]);
  const out: OwnerPlace[] = [];
  for (const r of libs.data || []) {
    if (r.business_type === 'hostel' || r.business_type === 'pg') continue; // mirrored rows
    out.push({
      id: r.id, kind: 'library', name: r.name, address: r.address, city: r.city, pin_code: r.pin_code,
      price: r.monthly_rate, images: r.images || [], amenities: (r.amenities || []).map(String),
      is_active: r.is_active !== false, views: r.views || 0, opening_time: r.opening_time,
      closing_time: r.closing_time, description: r.description, total_seats: r.total_seats,
    });
  }
  for (const [kind, res] of [['hostel', hostels], ['pg', pgs]] as const) {
    for (const r of res.data || []) {
      out.push({
        id: r.id, kind, name: r.name, address: r.address, city: r.city, price: r.rent,
        images: r.images || [], amenities: r.amenities || [], is_active: r.is_active !== false, views: r.views || 0,
      });
    }
  }
  return out;
}

export const tableFor = (k: PlaceKind) => (k === 'library' ? 'libraries' : k === 'hostel' ? 'hostels' : 'pgs');
