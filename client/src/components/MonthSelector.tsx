import { motion, AnimatePresence } from 'framer-motion';
import { currentMonth, shiftMonth, monthLabel } from '../utils/useMonth';

interface MonthSelectorProps {
  value: string;
  onChange: (month: string) => void;
}

// Shared ‹ Month Year › control for the Mini Mall and Expenses tabs.
// Big display label so the month reads like part of the dashboard, not a filter.
export default function MonthSelector({ value, onChange }: MonthSelectorProps) {
  const atCurrent = value >= currentMonth();

  const arrow = (dir: -1 | 1, disabled: boolean) => (
    <button
      onClick={() => !disabled && onChange(shiftMonth(value, dir))}
      disabled={disabled}
      aria-label={dir === -1 ? 'Previous month' : 'Next month'}
      className={`w-11 h-11 md:w-10 md:h-10 rounded-key flex items-center justify-center border
        ${disabled
          ? 'border-line text-gray-700 cursor-default'
          : 'border-line bg-ink-700/60 text-gray-200 hover:text-white hover:border-cobalt-light/60'}`}
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d={dir === -1 ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );

  return (
    <div className="flex items-center gap-2 md:gap-3">
      {arrow(-1, false)}
      <div className="relative w-40 md:w-52 text-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="block font-display text-xl md:text-2xl font-bold text-white"
          >
            {monthLabel(value)}
          </motion.span>
        </AnimatePresence>
      </div>
      {arrow(1, atCurrent)}
    </div>
  );
}
