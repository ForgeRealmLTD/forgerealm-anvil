import { motion } from 'framer-motion';
import type { MmProductRow } from '../../types-anvil';

interface SellThroughBarsProps {
  products: MmProductRow[];
}

// Horizontal sell-through ranking, best to worst. Secondary chart to the
// shelf heatmap: the heatmap answers "where sells", this answers "what".
export default function SellThroughBars({ products }: SellThroughBarsProps) {
  const ranked = products
    .filter((p) => !p.not_for_sale && p.sell_through !== null)
    .sort((a, b) => (b.sell_through ?? 0) - (a.sell_through ?? 0));

  if (ranked.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-6">
        Sell-through appears once the month has an opening count.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {ranked.map((p, i) => {
        const pct = Math.round((p.sell_through ?? 0) * 100);
        return (
          <div key={p.product_id} className="flex items-center gap-3">
            <div className="w-32 md:w-44 shrink-0 text-right">
              <span className="block text-sm font-medium text-gray-100 truncate">{p.name}</span>
              <span className="block text-2xs tabular-nums text-gray-500">{p.bay_code}</span>
            </div>
            <div className="flex-1 h-6 rounded-md bar-track overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: Math.min(i * 0.02, 0.4), duration: 0.45, ease: [0.2, 0.9, 0.25, 1] }}
                className={`h-full rounded-md origin-left ${pct >= 60 ? 'bar-fill' : pct >= 30 ? 'bar-fill-warm' : 'bar-fill-quiet'}`}
                style={{ width: `${Math.max(pct, 2)}%` }}
              />
            </div>
            <span className="w-12 shrink-0 text-base num text-white text-right">
              {pct}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
