import { motion } from 'framer-motion';
import { formatCurrency } from '../../utils/currency';
import type { ExpensesSummary } from '../../types-anvil';

interface CategoryBarsProps {
  summary: ExpensesSummary;
  monthName: string;
  prevMonthName: string;
}

// Grouped horizontal bars, this month vs last, per category. Answers the
// tab's headline question: am I spending more or less than last month, and
// on what?
export default function CategoryBars({ summary, monthName, prevMonthName }: CategoryBarsProps) {
  const withSpend = summary.categories.filter((c) => c.this_month > 0 || c.last_month > 0);
  const max = Math.max(1, ...withSpend.flatMap((c) => [c.this_month, c.last_month]));

  if (withSpend.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-6">
        Nothing recorded for {monthName} or {prevMonthName} yet.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-5 text-xs font-medium text-gray-300">
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-2.5 rounded-sm bar-fill inline-block" /> {monthName}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-2.5 rounded-sm bar-fill-quiet inline-block" /> {prevMonthName}
        </span>
      </div>
      {withSpend.map((c, i) => {
        const delta = c.this_month - c.last_month;
        return (
          <div key={c.id}>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-sm font-semibold text-gray-100">{c.name}</span>
              <span
                className={`text-xs tabular-nums font-medium
                  ${delta === 0 ? 'text-gray-500' : delta < 0 ? 'text-emerald-300' : 'text-gold'}`}
              >
                {delta === 0 ? '±0' : `${delta < 0 ? '−' : '+'}${formatCurrency(Math.abs(delta))}`}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-5 rounded-md bar-track overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: i * 0.03, duration: 0.45, ease: [0.2, 0.9, 0.25, 1] }}
                    className="h-full rounded-md bar-fill origin-left"
                    style={{ width: `${(c.this_month / max) * 100}%` }}
                  />
                </div>
                <span className="w-20 text-right text-sm num text-white">
                  {formatCurrency(c.this_month)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2.5 rounded bar-track overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: i * 0.03 + 0.06, duration: 0.45, ease: [0.2, 0.9, 0.25, 1] }}
                    className="h-full rounded bar-fill-quiet origin-left"
                    style={{ width: `${(c.last_month / max) * 100}%` }}
                  />
                </div>
                <span className="w-20 text-right text-xs tabular-nums text-gray-400">
                  {formatCurrency(c.last_month)}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
