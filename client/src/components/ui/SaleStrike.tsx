import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { formatCurrency } from '../../utils/currency';
import { spring } from './motion';

export interface Strike {
  amount: number;
  key: number;
}

interface SaleStrikeProps {
  strike: Strike | null;
  onDone: () => void;
}

// A fan of sparks thrown up and outward, like a hammer landing on hot metal.
const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (-165 + i * (150 / 13)) * (Math.PI / 180);
  const distance = 56 + ((i * 37) % 48);
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: i % 3 === 0 ? 6 : 4,
    delay: (i % 4) * 0.015,
  };
});

// The one celebratory moment in the app: a sale landing. It never takes
// focus or blocks a tap, so the next customer can be served straight away.
export default function SaleStrike({ strike, onDone }: SaleStrikeProps) {
  const reduce = useReducedMotion();
  const key = strike?.key;

  useEffect(() => {
    if (key === undefined) return;
    const timer = setTimeout(onDone, 1600);
    return () => clearTimeout(timer);
    // onDone is recreated every render; the strike key is what restarts the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <AnimatePresence>
      {strike && (
        <motion.div
          key={strike.key}
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-24 md:bottom-10 md:pl-72 z-[80] flex justify-center px-4 pointer-events-none"
          initial={{ opacity: 0, y: 28, scale: 0.86 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
          transition={spring.pop}
        >
          <div className="relative">
            {!reduce &&
              SPARKS.map((s, i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  className="absolute left-1/2 top-1/2 rounded-full bg-gold-light"
                  style={{ width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{ x: s.x, y: s.y, opacity: 0, scale: 0.2 }}
                  transition={{ duration: 0.62, ease: [0.1, 0.7, 0.3, 1], delay: 0.04 + s.delay }}
                />
              ))}
            <div className="relative flex items-center gap-3 rounded-full bg-ink-950 border border-gold/60 pl-2.5 pr-5 py-2.5 shadow-float">
              <span className="w-9 h-9 rounded-full bg-gold text-ink-950 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <span className="text-sm font-semibold text-gray-200 whitespace-nowrap">
                {strike.amount < 0 ? 'Refund recorded' : 'Sale recorded'}
              </span>
              <span className="num text-xl text-gold whitespace-nowrap">{formatCurrency(strike.amount)}</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
