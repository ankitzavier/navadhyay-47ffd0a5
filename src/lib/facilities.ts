// Encode/decode facilities with quantity + price into libraries.amenities text[]
// Format: "name|qty|price"  (backward compatible with plain "name" strings)

export type Facility = { name: string; qty: number; price: number };

export const PRESET_FACILITIES = [
  'AC', 'Non-AC', 'Fan', 'WiFi', 'Charging Point', 'Drinking Water',
  'Locker', 'Reading Light', 'Cabin', 'Flex Chair', 'Books', 'Printer',
  'Parking', 'CCTV', 'Washroom', 'Cafeteria',
];

export function decodeFacility(raw: string): Facility {
  const parts = raw.split('|');
  return {
    name: parts[0] || '',
    qty: parts[1] ? parseInt(parts[1]) || 0 : 0,
    price: parts[2] ? parseFloat(parts[2]) || 0 : 0,
  };
}

export function encodeFacility(f: Facility): string {
  return `${f.name}|${f.qty || 0}|${f.price || 0}`;
}

export function decodeFacilities(rows: string[] | null | undefined): Facility[] {
  return (rows || []).map(decodeFacility).filter(f => f.name);
}

export function encodeFacilities(list: Facility[]): string[] {
  return list.filter(f => f.name.trim()).map(encodeFacility);
}
