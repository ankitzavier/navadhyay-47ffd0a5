import confetti from 'canvas-confetti';

const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Brand: navy, gold, white
const COLORS = ['#1e3a8a', '#3b82f6', '#fbbf24', '#ffffff'];

export const burstConfetti = () => {
  if (reduced()) return;
  const defaults = { spread: 70, ticks: 200, gravity: 0.9, scalar: 1, colors: COLORS };
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.5, y: 0.6 } });
  setTimeout(() => {
    confetti({ ...defaults, particleCount: 60, angle: 60, origin: { x: 0, y: 0.7 } });
    confetti({ ...defaults, particleCount: 60, angle: 120, origin: { x: 1, y: 0.7 } });
  }, 180);
};
