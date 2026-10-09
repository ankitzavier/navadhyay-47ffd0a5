export type DiscoveryKind = 'listing' | 'library' | 'hostel' | 'pg';

export function discoveryDetailPath(kind: DiscoveryKind, id: string): string {
  if (kind === 'library') return `/student/library/${encodeURIComponent(id)}`;
  if (kind === 'listing') return `/student/listings/${encodeURIComponent(id)}`;
  return `/student/listings?${kind}=${encodeURIComponent(id)}`;
}

export function canOpenDiscoveryDetails(hasAccount: boolean): boolean {
  return hasAccount;
}

export function safeDiscoveryReturnPath(value: string | null): string | null {
  if (!value) return null;
  return /^\/student\/(?:library\/[a-zA-Z0-9-]+|listings\/[a-zA-Z0-9-]+|listings\?(?:hostel|pg)=[a-zA-Z0-9-]+)$/.test(value) ? value : null;
}

export const DISCOVERY_RETURN_KEY = 'navadhyay_discovery_return';