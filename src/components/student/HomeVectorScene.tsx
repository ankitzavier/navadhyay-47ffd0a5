import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

export type HomeScene = 'library' | 'hostel' | 'room' | 'books' | 'booking' | 'partner' | 'notes' | 'ai' | 'timer' | 'tracker' | 'calculator' | 'tuition' | 'sell' | 'rent' | 'services' | 'ranking' | 'community' | 'search' | 'streak' | 'location' | 'announcement' | 'inspiration' | 'tip' | 'earn' | 'invite' | 'home' | 'scanner' | 'hub' | 'more' | 'profile' | 'chat' | 'moon' | 'sun' | 'logout';

const outline = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** Small illustrated scenes rather than single-stroke glyphs. All colours come from theme tokens. */
export default function HomeVectorScene({ kind, className = 'h-10 w-10' }: { kind: HomeScene; className?: string }) {
  const reduced = useReducedMotion();
  const scene: Record<HomeScene, ReactNode> = {
    library: <><path d="M11 18h42v32H11z" fill="currentColor" fillOpacity=".13" /><path d="M15 13h34l4 5v32H11V18zM19 50V28h26v22M24 34v10M31 34v10M38 34v10" {...outline}/><path d="M28 13V8h8v5" {...outline}/></>,
    hostel: <><path d="M12 23 32 8l20 15v29H12z" fill="currentColor" fillOpacity=".13"/><path d="M9 25 32 8l23 17M13 23v29h38V23M27 52V36h10v16M19 29h5M40 29h5" {...outline}/><circle cx="32" cy="29" r="2" className="fill-student-yellow"/></>,
    room: <><rect x="9" y="13" width="46" height="39" rx="4" fill="currentColor" fillOpacity=".12"/><path d="M9 52V13h46v39M15 43h34M16 43V30h32v13M19 30v-6h11v6M16 52v-9M48 52v-9" {...outline}/><circle cx="44" cy="22" r="2" className="fill-student-yellow"/></>,
    books: <><path d="M9 18c9-3 16-2 23 2 7-4 14-5 23-2v34c-9-3-16-2-23 2-7-4-14-5-23-2z" fill="currentColor" fillOpacity=".13"/><path d="M9 18c9-3 16-2 23 2 7-4 14-5 23-2v34c-9-3-16-2-23 2-7-4-14-5-23-2zM32 20v34M15 27h10M39 27h10M15 34h8M41 34h8" {...outline}/></>,
    booking: <><rect x="10" y="15" width="44" height="40" rx="6" fill="currentColor" fillOpacity=".13"/><path d="M10 24h44M18 10v10M46 10v10M10 21v28a6 6 0 0 0 6 6h32a6 6 0 0 0 6-6V21a6 6 0 0 0-6-6H16a6 6 0 0 0-6 6Z" {...outline}/><path d="m24 39 6 6 11-13" {...outline}/></>,
    partner: <><circle cx="24" cy="25" r="8" fill="currentColor" fillOpacity=".18"/><circle cx="43" cy="27" r="7" fill="currentColor" fillOpacity=".18"/><path d="M24 17a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM10 52c0-8 6-13 14-13s14 5 14 13M43 20a7 7 0 1 1 0 14M42 40c7 0 12 5 12 12" {...outline}/></>,
    notes: <><path d="M16 9h25l9 9v36H16z" fill="currentColor" fillOpacity=".12"/><path d="M16 9h25l9 9v36H16zM41 9v9h9M23 28h20M23 35h20M23 42h12" {...outline}/><circle cx="12" cy="48" r="4" className="fill-student-yellow"/></>,
    ai: <><path d="M12 16h40v30H32l-12 9v-9h-8z" fill="currentColor" fillOpacity=".12"/><path d="M12 16h40v30H32l-12 9v-9h-8zM26 31h2M38 31h2M32 7v5M7 23v7M57 23v7" {...outline}/><path d="m32 23 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" className="fill-student-yellow"/></>,
    timer: <><circle cx="32" cy="35" r="20" fill="currentColor" fillOpacity=".12"/><circle cx="32" cy="35" r="20" {...outline}/><path d="M25 8h14M32 8v7M32 22v13l8 6M49 16l4-4" {...outline}/><circle cx="32" cy="35" r="2" className="fill-student-yellow"/></>,
    tracker: <><path d="M9 52V19h46v33z" fill="currentColor" fillOpacity=".12"/><path d="M9 52V19h46v33H9zM16 44l10-9 7 5 14-15M16 12h18" {...outline}/><circle cx="47" cy="25" r="3" className="fill-student-yellow"/></>,
    calculator: <><rect x="15" y="8" width="34" height="48" rx="5" fill="currentColor" fillOpacity=".12"/><rect x="15" y="8" width="34" height="48" rx="5" {...outline}/><path d="M21 16h22v9H21zM22 34h4M31 34h4M40 34h4M22 43h4M31 43h4M40 43h4" {...outline}/></>,
    tuition: <><path d="m7 23 25-13 25 13-25 13z" fill="currentColor" fillOpacity=".15"/><path d="m7 23 25-13 25 13-25 13zM17 29v12c8 8 22 8 30 0V29M53 25v18" {...outline}/><circle cx="53" cy="47" r="3" className="fill-student-yellow"/></>,
    sell: <><path d="M11 19h42l-4 36H15z" fill="currentColor" fillOpacity=".13"/><path d="M11 19h42l-4 36H15zM22 20v-5a10 10 0 0 1 20 0v5M24 38h16M32 30v16" {...outline}/></>,
    rent: <><path d="M11 23 32 8l21 15v29H11z" fill="currentColor" fillOpacity=".13"/><path d="M9 24 32 8l23 16M12 23v29h40V23M27 52V33h12v19M42 12h10v12" {...outline}/><circle cx="35" cy="42" r="1.5" className="fill-student-yellow"/></>,
    services: <><circle cx="32" cy="32" r="18" fill="currentColor" fillOpacity=".12"/><path d="M32 12v7M32 45v7M12 32h7M45 32h7M18 18l5 5M41 41l5 5M46 18l-5 5M23 41l-5 5M32 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" {...outline}/></>,
    ranking: <><path d="M16 12h32v17c0 10-7 16-16 16S16 39 16 29z" fill="currentColor" fillOpacity=".13"/><path d="M16 12h32v17c0 10-7 16-16 16S16 39 16 29V12ZM16 18H9v8c0 5 3 8 10 8M48 18h7v8c0 5-3 8-10 8M32 45v8M24 53h16" {...outline}/><path d="m32 20 2 5h5l-4 3 1 5-4-3-4 3 1-5-4-3h5z" className="fill-student-yellow"/></>,
    community: <><circle cx="32" cy="21" r="7" fill="currentColor" fillOpacity=".2"/><path d="M32 14a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM18 24a6 6 0 1 1 0 12M46 24a6 6 0 1 0 0 12M20 51c0-8 5-14 12-14s12 6 12 14M8 52c0-6 4-10 10-10M56 52c0-6-4-10-10-10" {...outline}/></>,
    search: <><circle cx="28" cy="27" r="17" fill="currentColor" fillOpacity=".12"/><circle cx="28" cy="27" r="17" {...outline}/><path d="m41 40 13 13M22 27h12M28 21v12" {...outline}/></>,
    streak: <><path d="M32 7c5 10 3 15-1 19 8-2 12-7 12-11 12 15 11 29 1 37-8 7-21 6-29-1C7 44 9 31 19 23c-1 8 2 12 5 14-1-9 4-17 8-30z" fill="currentColor" fillOpacity=".17"/><path d="M32 7c5 10 3 15-1 19 8-2 12-7 12-11 12 15 11 29 1 37-8 7-21 6-29-1C7 44 9 31 19 23c-1 8 2 12 5 14-1-9 4-17 8-30z" {...outline}/></>,
    location: <><path d="M32 8c-12 0-20 9-20 20 0 13 20 28 20 28s20-15 20-28c0-11-8-20-20-20z" fill="currentColor" fillOpacity=".14"/><path d="M32 8c-12 0-20 9-20 20 0 13 20 28 20 28s20-15 20-28c0-11-8-20-20-20z" {...outline}/><circle cx="32" cy="28" r="7" {...outline}/></>,
    announcement: <><path d="M12 29h13l23-13v31L25 35H12z" fill="currentColor" fillOpacity=".13"/><path d="M12 29h13l23-13v31L25 35H12zM25 35l4 16h-9l-3-16M53 24l5-4M54 34h6" {...outline}/></>,
    inspiration: <><path d="m32 7 6 17 18 8-18 7-6 18-7-18-17-7 17-8z" fill="currentColor" fillOpacity=".13"/><path d="m32 7 6 17 18 8-18 7-6 18-7-18-17-7 17-8z" {...outline}/><circle cx="48" cy="10" r="3" className="fill-student-yellow"/></>,
    tip: <><path d="M32 9a18 18 0 0 0-11 32v7h22v-7A18 18 0 0 0 32 9z" fill="currentColor" fillOpacity=".13"/><path d="M21 41a18 18 0 1 1 22 0v7H21v-7ZM23 54h18M26 48v6M38 48v6M28 36l4 5 4-5" {...outline}/></>,
    earn: <><circle cx="32" cy="32" r="23" fill="currentColor" fillOpacity=".13"/><circle cx="32" cy="32" r="23" {...outline}/><path d="M23 23h18M23 29h18M25 29c0 8 6 11 14 11M24 45l15-16" {...outline}/></>,
    invite: <><circle cx="25" cy="22" r="9" fill="currentColor" fillOpacity=".13"/><circle cx="25" cy="22" r="9" {...outline}/><path d="M8 53c0-10 7-16 17-16s17 6 17 16M48 19v18M39 28h18" {...outline}/></>,
    home: <><path d="M9 29 32 10l23 19v25H9z" fill="currentColor" fillOpacity=".12"/><path d="M7 29 32 8l25 21M11 26v28h42V26M26 54V37h12v17" {...outline}/></>,
    scanner: <><path d="M12 24V12h12M40 12h12v12M52 40v12H40M24 52H12V40M18 32h28" {...outline}/><path d="M23 27h18v10H23z" fill="currentColor" fillOpacity=".12"/></>,
    hub: <><path d="M11 15c8-2 15-1 21 4 6-5 13-6 21-4v38c-8-2-15-1-21 4-6-5-13-6-21-4z" fill="currentColor" fillOpacity=".12"/><path d="M11 15c8-2 15-1 21 4 6-5 13-6 21-4v38c-8-2-15-1-21 4-6-5-13-6-21-4zM32 19v38" {...outline}/></>,
    more: <><circle cx="15" cy="32" r="5" fill="currentColor" fillOpacity=".25"/><circle cx="32" cy="32" r="5" fill="currentColor" fillOpacity=".25"/><circle cx="49" cy="32" r="5" fill="currentColor" fillOpacity=".25"/><path d="M15 27a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM32 27a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM49 27a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" {...outline}/></>,
    profile: <><circle cx="32" cy="21" r="10" fill="currentColor" fillOpacity=".13"/><circle cx="32" cy="21" r="10" {...outline}/><path d="M12 54c0-12 9-18 20-18s20 6 20 18" {...outline}/></>,
    chat: <><path d="M10 14h44v32H30l-12 9v-9h-8z" fill="currentColor" fillOpacity=".12"/><path d="M10 14h44v32H30l-12 9v-9h-8zM19 26h26M19 34h19" {...outline}/></>,
    moon: <><path d="M44 47A21 21 0 0 1 22 14 21 21 0 1 0 44 47z" fill="currentColor" fillOpacity=".15"/><path d="M44 47A21 21 0 0 1 22 14 21 21 0 1 0 44 47z" {...outline}/></>,
    sun: <><circle cx="32" cy="32" r="11" fill="currentColor" fillOpacity=".15"/><circle cx="32" cy="32" r="11" {...outline}/><path d="M32 7v8M32 49v8M7 32h8M49 32h8M14 14l6 6M44 44l6 6M50 14l-6 6M20 44l-6 6" {...outline}/></>,
    logout: <><path d="M32 10H14v44h18M38 22l11 10-11 10M25 32h24" {...outline}/></>,
  };

  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={`shrink-0 overflow-visible ${className}`}>
    <motion.g initial={reduced ? false : { opacity: .65, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4, ease: 'easeOut' }} whileHover={reduced ? undefined : { y: -2, scale: 1.05 }}>
      {scene[kind]}
    </motion.g>
  </svg>;
}