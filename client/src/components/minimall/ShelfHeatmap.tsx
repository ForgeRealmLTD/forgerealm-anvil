import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { heatColor, heatTextColor } from '../../utils/heat';
import type { MmProductRow, MmSlot } from '../../types-anvil';

type Metric = 'sold' | 'revenue' | 'stock' | 'sell_through';

interface ShelfHeatmapProps {
  slots: MmSlot[];
  products: MmProductRow[];
  monthName: string;
  onSelect?: (row: MmProductRow) => void;
}

const TIER_LABELS: Record<number, string> = {
  1: 'Top',
  2: 'Eye level',
  3: 'Eye level',
  4: 'Waist',
  5: 'Bottom',
};

const METRICS: { key: Metric; short: string; caption: string }[] = [
  { key: 'sold', short: 'Sold', caption: 'Units sold' },
  { key: 'revenue', short: 'Revenue', caption: 'Revenue taken' },
  { key: 'stock', short: 'Stock', caption: 'Units on display' },
  { key: 'sell_through', short: 'Sell-thru', caption: 'Sell-through rate' },
];

function valueOf(row: MmProductRow | undefined, metric: Metric): number | null {
  if (!row) return null;
  switch (metric) {
    case 'sold':
      return row.units_sold;
    case 'revenue':
      return row.units_sold === null ? null : row.revenue;
    case 'stock':
      return row.display_qty;
    case 'sell_through':
      return row.sell_through;
  }
}

function formatValue(v: number | null, metric: Metric): string {
  if (v === null) return '–';
  if (metric === 'revenue') return `£${Math.round(v)}`;
  if (metric === 'sell_through') return `${Math.round(v * 100)}%`;
  return String(v);
}

// Tier totals answer the merchandising question directly ("do eye-level slots
// out-earn the bottom shelf?") instead of leaving the eye to add up a row.
function summarise(values: (number | null)[], metric: Metric): string | null {
  const present = values.filter((v): v is number => v !== null);
  if (present.length === 0) return null;
  if (metric === 'sell_through') {
    const mean = present.reduce((a, b) => a + b, 0) / present.length;
    return `${Math.round(mean * 100)}% avg`;
  }
  const total = present.reduce((a, b) => a + b, 0);
  if (metric === 'revenue') return `£${Math.round(total)}`;
  return `${total} ${metric === 'stock' ? 'out' : 'sold'}`;
}

// The MM12 shelf drawn as a shelf. Each slot is coloured on the navy→amber
// ramp by whichever metric is selected, sales data is the point, but stock
// keeps the grid useful before a month has ever been closed.
export default function ShelfHeatmap({ slots, products, monthName, onSelect }: ShelfHeatmapProps) {
  const [metric, setMetric] = useState<Metric>('sold');

  const byProduct = useMemo(() => new Map(products.map((p) => [p.product_id, p])), [products]);

  const tiers = useMemo(() => {
    const grouped = new Map<number, MmSlot[]>();
    for (const slot of slots) {
      if (!grouped.has(slot.tier)) grouped.set(slot.tier, []);
      grouped.get(slot.tier)!.push(slot);
    }
    return [...grouped.entries()]
      .sort(([a], [b]) => a - b)
      .map(([tier, list]) => [tier, list.sort((a, b) => a.position - b.position)] as const);
  }, [slots]);

  const cols = useMemo(() => Math.max(1, ...slots.map((s) => s.position)), [slots]);

  const max = useMemo(() => {
    let m = 0;
    for (const slot of slots) {
      const v = valueOf(slot.product_id ? byProduct.get(slot.product_id) : undefined, metric);
      if (v !== null && v > m) m = v;
    }
    return m;
  }, [slots, byProduct, metric]);

  // A ramp across zeroes is a lie, fall back to flat cells and say why.
  const hasSpread = max > 0;
  const active = METRICS.find((m) => m.key === metric)!;

  if (slots.length === 0) return null;

  return (
    <div>
      {/* Header + metric switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">The shelf</h2>
          <p className="text-sm text-gray-400">
            {active.caption}, {monthName}
          </p>
        </div>
        <div className="seg flex w-full sm:w-auto" role="tablist" aria-label="Shelf metric">
          {METRICS.map((m) => (
            <button
              key={m.key}
              role="tab"
              aria-selected={metric === m.key}
              onClick={() => setMetric(m.key)}
              className={`relative flex-1 sm:flex-none px-3.5 h-10 sm:h-9 rounded-[0.625rem] text-sm font-bold whitespace-nowrap
                ${metric === m.key ? 'text-ink-950' : 'text-gray-300 hover:text-white'}`}
            >
              {metric === m.key && (
                <motion.span
                  layoutId="shelf-metric-pill"
                  className="seg-on absolute inset-0 rounded-[0.625rem]"
                  transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.8 }}
                />
              )}
              <span className="relative">{m.short}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {tiers.map(([tier, tierSlots], tierIdx) => {
          const tierValues = tierSlots.map((s) =>
            valueOf(s.product_id ? byProduct.get(s.product_id) : undefined, metric)
          );
          const tierTotal = summarise(tierValues, metric);

          return (
            <div key={tier}>
              <div className="flex items-baseline justify-between mb-1.5 px-0.5">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm text-gray-200 font-bold">
                    Tier {tier}
                  </span>
                  <span className="text-xs text-gray-400">{TIER_LABELS[tier] || ''}</span>
                </div>
                {tierTotal && (
                  <span className="text-xs tabular-nums text-gray-300 font-semibold">{tierTotal}</span>
                )}
              </div>

              {/* One shelf. Scrolls horizontally on mobile so cells stay tappable. */}
              <div className="overflow-x-auto pb-1 -mx-1 px-1">
                <div
                  className="flex gap-1.5 min-w-max md:min-w-0 md:grid"
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                >
                  {tierSlots.map((slot, i) => {
                    const row = slot.product_id ? byProduct.get(slot.product_id) : undefined;
                    const v = valueOf(row, metric);
                    const t = hasSpread && v !== null ? v / max : 0;
                    const empty = !slot.product_id;
                    const dead = slot.not_for_sale;
                    const lit = hasSpread && v !== null && v > 0;
                    const fg = lit ? heatTextColor(t) : 'rgba(255,255,255,0.72)';

                    return (
                      <motion.button
                        key={slot.id}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: tierIdx * 0.04 + i * 0.012, duration: 0.22 }}
                        onClick={() => row && onSelect?.(row)}
                        disabled={!row}
                        title={slot.product_name || undefined}
                        className={`relative w-[116px] md:w-auto h-24 rounded-xl border text-left p-2 overflow-hidden flex flex-col
                          ${empty ? 'border-dashed border-line-strong' : 'border-transparent'}
                          ${row ? 'md:hover:ring-2 md:hover:ring-ice/70 cursor-pointer' : 'cursor-default'}`}
                        style={{
                          backgroundColor: empty
                            ? 'transparent'
                            : dead
                              ? '#0e182d'
                              : lit
                                ? heatColor(t)
                                : '#162342',
                        }}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span
                            className="text-2xs tabular-nums font-semibold leading-none"
                            style={{ color: empty || dead ? 'rgba(194,206,230,0.55)' : lit ? fg : 'rgba(194,206,230,0.7)', opacity: lit ? 0.8 : 1 }}
                          >
                            {slot.bay_code}
                          </span>
                          {row?.flag && (
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-ink-950/70 ${
                                row.flag === 'restock' ? 'bg-ice' : 'bg-red-400'
                              }`}
                              title={row.flag === 'restock' ? 'Needs restocking' : 'Needs printing'}
                            />
                          )}
                        </div>

                        {empty ? (
                          <span className="block text-xs text-gray-500 mt-2">Empty bay</span>
                        ) : (
                          <>
                            <span
                              className="block text-xs font-semibold leading-[1.2] mt-1.5 line-clamp-2"
                              style={{ color: dead ? 'rgba(194,206,230,0.6)' : fg }}
                            >
                              {slot.product_name}
                            </span>
                            <div className="mt-auto flex items-end justify-between gap-1">
                              <span
                                className="text-2xs tabular-nums font-medium leading-none"
                                style={{ color: lit ? fg : 'rgba(194,206,230,0.6)', opacity: lit ? 0.8 : 1 }}
                              >
                                {slot.price !== null ? `£${slot.price}` : ''}
                              </span>
                              <span
                                className="num text-lg leading-none"
                                style={{ color: dead ? 'rgba(194,206,230,0.5)' : fg }}
                              >
                                {dead ? '–' : formatValue(v, metric)}
                              </span>
                            </div>
                          </>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* The shelf board itself */}
              <div className="h-1.5 mt-1 rounded-sm bg-ink-600" />
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
        {hasSpread ? (
          <div className="flex items-center gap-2">
            <span className="text-2xs text-gray-500">{formatValue(0, metric)}</span>
            <div
              className="h-2.5 w-36 rounded-full"
              style={{ background: `linear-gradient(90deg, ${heatColor(0)}, ${heatColor(0.25)}, ${heatColor(0.5)}, ${heatColor(0.75)}, ${heatColor(1)})` }}
            />
            <span className="text-2xs text-gray-500">{formatValue(max, metric)}</span>
          </div>
        ) : (
          <span className="text-2xs text-gray-500">
            {metric === 'stock'
              ? 'No stock on display yet. Tap a bay to enter counts.'
              : `No ${active.caption.toLowerCase()} for ${monthName} yet. Try Stock, or open a cycle and enter counts.`}
          </span>
        )}
        <span className="text-xs text-gray-400">Tap a slot for detail &amp; restock</span>
      </div>
    </div>
  );
}
