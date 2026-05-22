import { motion } from 'framer-motion';
import { AnimatedVector, drawTransition } from './AnimatedVector';

type V = { size?: number; className?: string };

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
};

/* ============ Generic ============ */

export const VecUsers = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="18" cy="19" r="5" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.circle cx="32" cy="19" r="5" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.15)} />
    <motion.path d="M8 38c0-5 5-8 10-8s10 3 10 8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
    <motion.path d="M28 30c5 0 12 3 12 8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.45)} />
  </AnimatedVector>
);

export const VecRupee = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="24" cy="24" r="18" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M16 16h16M16 22h16M18 22c0 5 4 8 9 8M16 38l14-14" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
  </AnimatedVector>
);

export const VecSeat = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M12 22V14a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M8 22h32v8H8z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.2)} />
    <motion.path d="M12 30v8M36 30v8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.4)} />
  </AnimatedVector>
);

export const VecTrend = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M6 36L18 22l8 8L42 12" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M30 12h12v12" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.4)} />
    <motion.circle cx="18" cy="22" r="2" fill="currentColor"
      initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 0.6, duration: 0.5 }} />
  </AnimatedVector>
);

export const VecScan = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M8 16V10a2 2 0 0 1 2-2h6M32 8h6a2 2 0 0 1 2 2v6M40 32v6a2 2 0 0 1-2 2h-6M16 40h-6a2 2 0 0 1-2-2v-6" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.line x1="10" y1="24" x2="38" y2="24" {...stroke}
      initial={{ pathLength: 0, opacity: 0.4 }}
      animate={{ pathLength: 1, opacity: [0.4, 1, 0.4], y1: [22, 26, 22], y2: [22, 26, 22] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }} />
  </AnimatedVector>
);

export const VecBell = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M12 32V22a12 12 0 0 1 24 0v10l3 4H9z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M20 38a4 4 0 0 0 8 0" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.4)} />
    <motion.g style={{ originX: '24px', originY: '12px' }}
      animate={{ rotate: [0, -8, 8, -4, 4, 0] }}
      transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.6 }}>
      <circle cx="24" cy="8" r="2" fill="currentColor" />
    </motion.g>
  </AnimatedVector>
);

export const VecCalendar = (p: V) => (
  <AnimatedVector {...p}>
    <motion.rect x="8" y="10" width="32" height="30" rx="3" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M8 20h32M16 6v8M32 6v8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.25)} />
    <motion.path d="M16 28l3 3 6-6" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.6)} />
  </AnimatedVector>
);

export const VecChart = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M8 40h32" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    {[
      { x: 12, h: 12 },
      { x: 20, h: 22 },
      { x: 28, h: 16 },
      { x: 36, h: 28 },
    ].map((b, i) => (
      <motion.rect key={i} x={b.x} width="4" rx="1" fill="currentColor"
        initial={{ y: 40, height: 0 }}
        animate={{ y: 40 - b.h, height: b.h }}
        transition={{ delay: 0.2 + i * 0.12, duration: 0.5, ease: 'easeOut' }} />
    ))}
  </AnimatedVector>
);

export const VecPlus = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="24" cy="24" r="16" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M24 16v16M16 24h16" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.35)} />
  </AnimatedVector>
);

export const VecLogOut = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M20 10h-8a2 2 0 0 0-2 2v24a2 2 0 0 0 2 2h8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M28 16l8 8-8 8M18 24h18" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
  </AnimatedVector>
);

/* ============ PG ============ */

export const VecBed = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M6 36V14M6 22h28a8 8 0 0 1 8 8v6M6 36h36" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.circle cx="14" cy="26" r="3" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.4)} />
  </AnimatedVector>
);

export const VecKey = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="14" cy="24" r="6" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M20 24h22M36 24v6M30 24v4" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
  </AnimatedVector>
);

export const VecHouse = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M8 22L24 8l16 14v18a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M20 40V28h8v12" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.4)} />
  </AnimatedVector>
);

/* ============ Coaching ============ */

export const VecChalkboard = (p: V) => (
  <AnimatedVector {...p}>
    <motion.rect x="6" y="8" width="36" height="24" rx="2" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M12 16h18M12 22h12" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
    <motion.path d="M16 32v6M32 32v6M20 40h8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.55)} />
  </AnimatedVector>
);

export const VecBook = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M8 10c6 0 12 2 16 4 4-2 10-4 16-4v28c-6 0-12 2-16 4-4-2-10-4-16-4z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.line x1="24" y1="14" x2="24" y2="42" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.5)} />
  </AnimatedVector>
);

export const VecBatch = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="24" cy="14" r="5" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.circle cx="12" cy="22" r="4" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.15)} />
    <motion.circle cx="36" cy="22" r="4" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
    <motion.path d="M6 38c0-5 4-7 8-7M30 31c4 0 8 2 8 7M16 38c0-5 4-8 8-8s8 3 8 8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.45)} />
  </AnimatedVector>
);

export const VecCap = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M4 20l20-10 20 10-20 10z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M12 24v8c0 3 6 6 12 6s12-3 12-6v-8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.35)} />
    <motion.path d="M40 20v10" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.55)} />
  </AnimatedVector>
);

/* ============ Extras for home tiles & nav ============ */

export const VecPencil = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M10 38l4-10L34 8l6 6L20 34z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M28 14l6 6" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
    <motion.path d="M8 42h32" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.55)} />
  </AnimatedVector>
);

export const VecDoor = (p: V) => (
  <motion.g
    animate={{}}
  >
    <AnimatedVector {...p}>
      <motion.path d="M10 42V8h20a4 4 0 0 1 4 4v30" {...stroke}
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
      <motion.path d="M6 42h36" {...stroke}
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
      <motion.circle cx="28" cy="26" r="1.8" fill="currentColor"
        initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 }} />
    </AnimatedVector>
  </motion.g>
);

export const VecTool = (p: V) => (
  <AnimatedVector {...p}>
    <motion.g style={{ originX: '24px', originY: '24px' }}
      animate={{ rotate: [0, -8, 8, 0] }}
      transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.5 }}>
      <motion.path d="M30 8a8 8 0 0 0-7 12L8 35l5 5 15-15a8 8 0 0 0 12-7l-6 6-4-4z" {...stroke}
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    </motion.g>
  </AnimatedVector>
);

export const VecNote = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M10 8h22l8 8v24a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M32 8v8h8" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)} />
    <motion.path d="M14 24h16M14 30h16M14 36h10" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.5)} />
  </AnimatedVector>
);

export const VecChat = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M8 12a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H20l-8 6v-6h-0a4 4 0 0 1-4-4z" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    {[16, 24, 32].map((cx, i) => (
      <motion.circle key={cx} cx={cx} cy="21" r="1.6" fill="currentColor"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
    ))}
  </AnimatedVector>
);

export const VecTimer = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M18 6h12M24 6v4" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.circle cx="24" cy="26" r="14" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.2)} />
    <motion.g style={{ originX: '24px', originY: '26px' }}
      animate={{ rotate: 360 }}
      transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}>
      <line x1="24" y1="26" x2="24" y2="16" {...stroke} />
    </motion.g>
    <circle cx="24" cy="26" r="1.5" fill="currentColor" />
  </AnimatedVector>
);

export const VecCommunity = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="24" cy="14" r="5" {...stroke}
      initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0, type: 'spring' }} />
    <motion.circle cx="12" cy="22" r="4" {...stroke}
      initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15, type: 'spring' }} />
    <motion.circle cx="36" cy="22" r="4" {...stroke}
      initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring' }} />
    <motion.path d="M16 38c0-4 4-8 8-8s8 4 8 8M4 38c0-3 3-6 7-6M44 38c0-3-3-6-7-6" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.4)} />
  </AnimatedVector>
);

export const VecHome = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M6 24L24 8l18 16" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.path d="M10 22v18h28V22" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.25)} />
    <motion.path d="M20 40V28h8v12" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.5)} />
  </AnimatedVector>
);

export const VecCompass = (p: V) => (
  <AnimatedVector {...p}>
    <motion.circle cx="24" cy="24" r="17" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.g style={{ originX: '24px', originY: '24px' }}
      animate={{ rotate: [0, 360] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
      <motion.path d="M24 14l4 10-4 10-4-10z" fill="currentColor" fillOpacity="0.3" {...stroke} />
    </motion.g>
  </AnimatedVector>
);

export const VecDots = (p: V) => (
  <AnimatedVector {...p}>
    {[14, 24, 34].map((cx, i) => (
      <motion.circle key={cx} cx={cx} cy="24" r="3" fill="currentColor"
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
    ))}
  </AnimatedVector>
);

export const VecScanCenter = (p: V) => (
  <AnimatedVector {...p}>
    <motion.path d="M10 16V12a2 2 0 0 1 2-2h4M32 10h4a2 2 0 0 1 2 2v4M38 32v4a2 2 0 0 1-2 2h-4M16 38h-4a2 2 0 0 1-2-2v-4" {...stroke}
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()} />
    <motion.line x1="14" y1="24" x2="34" y2="24" {...stroke}
      animate={{ y1: [20, 28, 20], y2: [20, 28, 20] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} />
  </AnimatedVector>
);
