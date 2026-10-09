import { BusinessTypeScene } from './OwnerLandingVectors';

type Kind = 'library' | 'stay' | 'coaching' | 'books';

export const StudentChoiceScene = () => (
  <svg viewBox="0 0 280 180" role="img" aria-label="Nearby study options becoming a clear choice" className="h-44 w-full max-w-xs text-accent" fill="none">
    <path d="M24 158h232" stroke="hsl(var(--border))" strokeWidth="3" strokeLinecap="round" />
    <rect x="78" y="22" width="124" height="136" rx="18" fill="hsl(var(--card))" stroke="currentColor" strokeWidth="3" />
    <path d="M120 34h40" stroke="hsl(var(--border))" strokeWidth="4" strokeLinecap="round" />
    <rect x="92" y="50" width="96" height="38" rx="8" fill="hsl(var(--accent) / .1)" />
    <path d="M109 59a8 8 0 0 0-8 8c0 6 8 13 8 13s8-7 8-13a8 8 0 0 0-8-8Z" stroke="currentColor" strokeWidth="2" />
    <circle cx="109" cy="67" r="2.5" fill="currentColor" />
    <path d="M131 64h41m-41 11h28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <rect x="92" y="99" width="96" height="38" rx="8" fill="hsl(var(--success) / .1)" />
    <circle cx="109" cy="118" r="10" fill="hsl(var(--success))" />
    <path d="m104 118 3 3 7-7" stroke="hsl(var(--primary-foreground))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M131 113h41m-41 11h28" stroke="hsl(var(--success))" strokeWidth="3" strokeLinecap="round" />
    <path d="M35 83V56l20-12 20 12v27H35Z" fill="hsl(var(--accent) / .12)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M44 62h6m10 0h6M50 83V72h10v11" stroke="currentColor" strokeWidth="2" />
    <path d="M211 85c10-4 20-4 30 1v42c-10-5-20-5-30-1V85Zm50 0c-7-3-14-3-20 1v42c6-4 13-4 20-1V85Z" fill="hsl(var(--warning) / .2)" stroke="hsl(var(--foreground))" strokeWidth="2" strokeLinejoin="round" />
    <path d="m218 53 4 4 8-9" stroke="hsl(var(--success))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="49" cy="115" r="5" fill="hsl(var(--warning))" />
  </svg>
);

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