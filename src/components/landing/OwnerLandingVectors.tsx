import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

type SceneProps = {
  className?: string;
  kind?: 'library' | 'coaching' | 'hostel' | 'pg';
};

const palette = {
  accent: 'hsl(var(--accent))',
  foreground: 'hsl(var(--foreground))',
  muted: 'hsl(var(--muted))',
  card: 'hsl(var(--card))',
  border: 'hsl(var(--border))',
  warning: 'hsl(var(--warning))',
  success: 'hsl(var(--success))',
};

const Frame = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 640 520" role="img" className={className} fill="none">
    {children}
  </svg>
);

const Owner = ({ x = 390, y = 126 }: { x?: number; y?: number }) => (
  <g>
    <circle cx={x} cy={y} r="39" fill={palette.foreground} />
    <path d={`M${x - 34} ${y + 34} Q${x} ${y + 17} ${x + 34} ${y + 34} L${x + 56} ${y + 140} H${x - 56}Z`} fill={palette.accent} />
    <path d={`M${x - 12} ${y - 1}q12 11 24 0`} stroke={palette.card} strokeWidth="4" strokeLinecap="round" />
  </g>
);

export const OwnerHeroScene = ({ className = '' }: SceneProps) => {
  const reduceMotion = useReducedMotion();
  return (
    <Frame className={className}>
      <rect x="48" y="64" width="544" height="392" rx="34" fill={palette.card} stroke={palette.border} strokeWidth="2" />
      <rect x="48" y="64" width="544" height="55" rx="34" fill={palette.muted} />
      <circle cx="83" cy="92" r="7" fill={palette.accent} />
      <circle cx="107" cy="92" r="7" fill={palette.warning} />
      <circle cx="131" cy="92" r="7" fill={palette.success} />
      <motion.g animate={reduceMotion ? undefined : { y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x="82" y="150" width="202" height="264" rx="18" fill={palette.muted} />
        <rect x="107" y="183" width="152" height="18" rx="9" fill={palette.accent} opacity=".8" />
        {[0, 1, 2].map(row => [0, 1, 2].map(col => (
          <rect key={`${row}-${col}`} x={108 + col * 49} y={232 + row * 48} width="35" height="31" rx="8" fill={(row + col) % 3 === 0 ? palette.warning : palette.card} stroke={palette.border} />
        )))}
        <rect x="107" y="378" width="98" height="12" rx="6" fill={palette.foreground} opacity=".22" />
      </motion.g>
      <Owner x={420} y={207} />
      <motion.g animate={reduceMotion ? undefined : { x: [0, 8, 0], y: [0, -4, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x="424" y="325" width="128" height="86" rx="16" fill={palette.card} stroke={palette.foreground} strokeWidth="3" />
        <path d="M448 370l18-18 17 13 22-26 22 18" stroke={palette.accent} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      <motion.circle cx="561" cy="155" r="13" fill={palette.success} animate={reduceMotion ? undefined : { scale: [1, 1.16, 1] }} transition={{ duration: 2, repeat: Infinity }} />
      <path d="m555 155 4 4 8-9" stroke={palette.card} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
};

export const BusinessTypeScene = ({ className = '', kind = 'library' }: SceneProps) => {
  const isStay = kind === 'hostel' || kind === 'pg';
  return (
    <svg viewBox="0 0 180 125" role="img" className={className} fill="none">
      <path d="M24 104h132" stroke={palette.border} strokeWidth="3" strokeLinecap="round" />
      {isStay ? (
        <>
          <path d="M43 104V39l47-25 47 25v65" fill={palette.muted} stroke={palette.foreground} strokeWidth="3" strokeLinejoin="round" />
          {[0, 1].map(r => [0, 1, 2].map(c => <rect key={`${r}-${c}`} x={57 + c * 25} y={46 + r * 25} width="14" height="14" rx="3" fill={(r + c) % 2 ? palette.card : palette.accent} />))}
          <path d="M80 104V83h20v21" fill={palette.warning} stroke={palette.foreground} strokeWidth="3" />
        </>
      ) : kind === 'coaching' ? (
        <>
          <rect x="38" y="22" width="104" height="65" rx="8" fill={palette.muted} stroke={palette.foreground} strokeWidth="3" />
          <path d="M56 44h64M56 59h45" stroke={palette.accent} strokeWidth="5" strokeLinecap="round" />
          <circle cx="58" cy="98" r="12" fill={palette.warning} /><circle cx="90" cy="98" r="12" fill={palette.accent} /><circle cx="122" cy="98" r="12" fill={palette.success} />
        </>
      ) : (
        <>
          <path d="M35 104V32h110v72" fill={palette.muted} stroke={palette.foreground} strokeWidth="3" />
          <path d="M54 51h72M54 66h50" stroke={palette.accent} strokeWidth="5" strokeLinecap="round" />
          <path d="M55 104V83h26v21M99 104V83h26v21" fill={palette.card} stroke={palette.foreground} strokeWidth="3" />
        </>
      )}
    </svg>
  );
};

export const DiscoveryScene = ({ className = '' }: SceneProps) => (
  <Frame className={className}>
    <rect x="73" y="76" width="494" height="362" rx="32" fill={palette.card} stroke={palette.border} strokeWidth="2" />
    <rect x="111" y="115" width="418" height="58" rx="29" fill={palette.muted} />
    <circle cx="148" cy="144" r="12" stroke={palette.accent} strokeWidth="5" /><path d="m158 154 14 14" stroke={palette.accent} strokeWidth="5" strokeLinecap="round" />
    {[0, 1, 2].map(i => <motion.rect key={i} x={111} y={204 + i * 70} width={418 - i * 28} height="50" rx="12" fill={i === 0 ? palette.accent : palette.muted} opacity={i === 0 ? .85 : 1} initial={{ x: 85, opacity: 0 }} whileInView={{ x: 111, opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * .12 }} />)}
    <motion.path d="M450 245c34-54 92-36 92 12 0 40-50 79-50 79s-50-39-50-79c0-4 0-8 2-12" fill={palette.warning} animate={{ y: [0, -7, 0] }} transition={{ duration: 3, repeat: Infinity }} />
    <circle cx="492" cy="256" r="17" fill={palette.card} />
  </Frame>
);

export const PrivateChatScene = ({ className = '' }: SceneProps) => (
  <Frame className={className}>
    <rect x="85" y="92" width="470" height="330" rx="34" fill={palette.card} stroke={palette.border} strokeWidth="2" />
    <motion.path d="M130 157h227a26 26 0 0 1 26 26v38a26 26 0 0 1-26 26H190l-42 32v-32h-18a26 26 0 0 1-26-26v-38a26 26 0 0 1 26-26Z" fill={palette.muted} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} />
    <motion.path d="M278 281h226a26 26 0 0 1 26 26v37a26 26 0 0 1-26 26H337l-42 29v-29h-17a26 26 0 0 1-26-26v-37a26 26 0 0 1 26-26Z" fill={palette.accent} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: .15 }} />
    {[166, 198, 230].map((x, i) => <motion.circle key={x} cx={x} cy="202" r="8" fill={palette.foreground} opacity=".5" animate={{ y: [0, -6, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * .15 }} />)}
    <circle cx="433" cy="325" r="34" fill={palette.card} opacity=".95" />
    <rect x="417" y="318" width="32" height="25" rx="6" stroke={palette.success} strokeWidth="5" />
    <path d="M424 318v-8a9 9 0 0 1 18 0v8" stroke={palette.success} strokeWidth="5" />
  </Frame>
);

export const OperationsScene = ({ className = '' }: SceneProps) => (
  <Frame className={className}>
    <rect x="68" y="72" width="504" height="374" rx="32" fill={palette.card} stroke={palette.border} strokeWidth="2" />
    {[0, 1, 2].map(r => [0, 1, 2, 3].map(c => <motion.rect key={`${r}-${c}`} x={106 + c * 83} y={116 + r * 73} width="58" height="47" rx="12" fill={(r + c) % 4 === 0 ? palette.warning : palette.success} opacity={(r + c) % 4 === 0 ? .8 : .65} initial={{ scale: .8, opacity: 0 }} whileInView={{ scale: 1, opacity: (r + c) % 4 === 0 ? .8 : .65 }} viewport={{ once: true }} transition={{ delay: (r * 4 + c) * .04 }} />)))}
    <rect x="106" y="357" width="126" height="50" rx="14" fill={palette.accent} />
    <path d="m138 381 12 12 25-28" stroke={palette.card} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="260" y="357" width="274" height="17" rx="8" fill={palette.muted} /><rect x="260" y="390" width="191" height="17" rx="8" fill={palette.muted} />
  </Frame>
);

export const AnalyticsScene = ({ className = '' }: SceneProps) => (
  <Frame className={className}>
    <rect x="65" y="74" width="510" height="370" rx="32" fill={palette.card} stroke={palette.border} strokeWidth="2" />
    <circle cx="140" cy="145" r="42" fill={palette.accent} opacity=".15" /><text x="140" y="155" textAnchor="middle" fill={palette.accent} fontSize="30" fontWeight="700">₹</text>
    <rect x="213" y="118" width="302" height="20" rx="10" fill={palette.muted} /><rect x="213" y="154" width="205" height="15" rx="8" fill={palette.muted} />
    <path d="M106 355 186 296l69 34 92-105 74 43 101-105" stroke={palette.accent} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    {[['106','355'],['186','296'],['255','330'],['347','225'],['421','268'],['522','163']].map(([x,y], i) => <motion.circle key={i} cx={x} cy={y} r="11" fill={palette.card} stroke={palette.accent} strokeWidth="7" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: i * .1 }} />)}
  </Frame>
);