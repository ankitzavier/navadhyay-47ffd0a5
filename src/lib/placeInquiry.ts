export function placeInquiryPath(ownerId: string, name: string, kind: 'hostel' | 'pg', placeId: string): string {
  const params = new URLSearchParams({
    to: ownerId,
    prefill: `Hi, I am interested in ${name}. Is it available?\n${window.location.origin}/student/place/${kind}/${encodeURIComponent(placeId)}`,
  });
  return `/student/chat-hub?${params}`;
}