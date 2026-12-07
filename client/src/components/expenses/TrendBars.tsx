import { motion } from 'framer-motion';
import { formatCurrency } from '../../utils/currency';
import { monthLabel } from '../../utils/useMonth';
import type { ExpensesSummary } from '../../types-anvil';

interface TrendBarsProps {
  summary: ExpensesSummary;
}

// Twelve months of total spend, ending at the selected month.
export default function TrendBars({ summary }: TrendBarsProps) {
  const points = summary.trend;
  if (points.length === 0) {
    return <p className="text-sm text-gray-400 py-6">No spend recorded in the last year.</p>;
  }
  const max = Math.max(1, ...points.map((p) => p.total));

  return (
    <div>
      <div className="flex items-end gap-1.5 md:gap-2 h-40 pt-5">
        {points.map((p, i) => {
          const isSelected = p.month === summary.month;
          return (
            <div key={p.month} className="flex-1 flex flex-col items-center justify-end h-full group relative">
              <span className={`absolute -top-5 ${i === points.length - 1 ? 'right-0' : i === 0 ? 'left-0' : ''} transition-opacity text-xs tabular-nums whitespace-nowrap pointer-events-none ${isSelected ? 'opacity-100 text-gold font-bold' : 'opacity-0 group-hover:opacity-100 text-gray-200'}`}>
                {formatCurrency(p.total)}
              </span>
              <motion.div
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: i * 0.025, duration: 0.4, ease: [0.2, 0.9, 0.25, 1] }}
                className={`w-full rounded-t-md origin-bottom ${isSelected ? 'bar-fill-y' : 'bar-fill-y-quiet group-hover:brightness-125'}`}
                style={{ height: `${Math.max((p.total / max) * 100, 2)}%` }}
              />
              <span className={`mt-1.5 text-xs ${isSelected ? 'text-gold font-bold' : 'text-gray-400'}`}>
                {monthLabel(p.month).slice(0, 3)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
