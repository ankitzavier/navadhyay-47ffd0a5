import { BusinessTypeScene } from './OwnerLandingVectors';

type Kind = 'library' | 'stay' | 'coaching' | 'books';

export const StudentCategoryScene = ({ kind }: { kind: Kind }) => {
  if (kind !== 'books') {
    return <BusinessTypeScene kind={kind === 'stay' ? 'hostel' : kind} className="h-24 w-full" />;
  }
  return (
    <svg viewBox="0 0 180 125" role="img" aria-label="Books and notes illustration" className="h-24 w-full" fill="none">
      <path d="M25 105h130" stroke="hsl(var(--border))" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 38c17-7 37-7 54 2v62c-17-9-37-9-54-2V38Zm108 0c-17-7-37-7-54 2v62c17-9 37-9 54-2V38Z" fill="hsl(var(--muted))" stroke="hsl(var(--foreground))" strokeWidth="3" strokeLinejoin="round" />
      <path d="M49 56h25M49 67h25M49 78h18M106 56h25M106 67h25M106 78h18" stroke="hsl(var(--accent))" strokeWidth="4" strokeLinecap="round" />
      <path d="M90 40v62" stroke="hsl(var(--foreground))" strokeWidth="3" />
      <circle cx="142" cy="29" r="12" fill="hsl(var(--warning))" />
    </svg>
  );
};