import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { apiGet, apiPost } from '../utils/api';
import { formatCurrency } from '../utils/currency';
import { useMonth, monthLabel, currentMonth } from '../utils/useMonth';
import MonthSelector from '../components/MonthSelector';
import ShelfHeatmap from '../components/minimall/ShelfHeatmap';
import BackRoom from '../components/minimall/BackRoom';
import BackStockForm from '../components/minimall/BackStockForm';
import SellThroughBars from '../components/minimall/SellThroughBars';
import ProductSheet from '../components/minimall/ProductSheet';
import CloseMonthSheet from '../components/minimall/CloseMonthSheet';
import SlotForm from '../components/minimall/SlotForm';
import type { MmBackRoomRow, MmOverview, MmProductRow, MmSlotPreset } from '../types-anvil';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-panel bg-ink-800/60 border border-line p-4 md:p-6 ${className}`}>
      {children}
    </div>
  );
}

// One figure in the monthly readout. The lead figure is the verdict on the
// month; the rest sit beside it at a quieter size.
function StatCard({ label, value, sub, tone, lead }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad'; lead?: boolean }) {
  return (
    <div className={lead ? 'col-span-2 md:col-span-1' : ''}>
      <span className="block text-sm font-medium text-gray-400">{label}</span>
      <span
        className={`block num mt-1 leading-none ${lead ? 'text-5xl md:text-6xl' : 'text-2xl md:text-3xl'}
          ${tone === 'good' ? 'text-emerald-300' : tone === 'bad' ? 'text-red-300' : lead ? 'text-gold' : 'text-white'}`}
      >
        {value}
      </span>
      {sub && <span className="block text-xs text-gray-400 mt-1.5">{sub}</span>}
    </div>
  );
}

export default function MiniMall() {
  const [month, setMonth] = useMonth();
  const [data, setData] = useState<MmOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MmProductRow | null>(null);
  const [closing, setClosing] = useState(false);
  const [openingCycle, setOpeningCycle] = useState(false);
  // null = closed; { row } = editing that bay; { row: null } = adding a new one,
  // optionally pre-filled with a product that already has back stock.
  const [slotForm, setSlotForm] = useState<{
    row: MmProductRow | null;
    preset?: MmSlotPreset;
  } | null>(null);
  // null = closed; { row } = topping up or recounting that line;
  // { row: null } = putting something new into the back.
  const [backStockForm, setBackStockForm] = useState<{ row: MmBackRoomRow | null } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const overview = await apiGet<MmOverview>(`/mini-mall/overview?month=${month}`);
      setData(overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const startCycle = async () => {
    if (openingCycle) return;
    setOpeningCycle(true);
    try {
      await apiPost('/mini-mall/months', { month });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open month');
    } finally {
      setOpeningCycle(false);
    }
  };

  // Putting stock out reuses the product sheet, which already has the stepper
  // and the back-stock ceiling; the back room just points it at the right row.
  const putOut = (row: MmBackRoomRow) => {
    const product = (data?.products ?? []).find((p) => p.product_id === row.product_id);
    if (product) setSelected(product);
  };

  const assignBay = (row: MmBackRoomRow) => {
    setSlotForm({
      row: null,
      preset: {
        product_id: row.product_id,
        name: row.name,
        colour: row.colour,
        category: row.category,
        back_qty: row.back_qty,
      },
    });
  };

  const monthName = monthLabel(month);
  const record = data?.month_record ?? null;
  const rollup = data?.rollup;
  const hasShelf = (data?.slots.length ?? 0) > 0;
  const flagged = (data?.products ?? []).filter((p) => p.flag);
  // Widest tier wins, so a shelf that isn't ten-across still auto-fills
  // sensible tier/position defaults in the bay form.
  const slotsPerTier = Math.max(10, ...(data?.slots ?? []).map((s) => s.position));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex-1 min-w-0 w-full max-w-6xl mx-auto px-4 md:px-8 pt-16 md:pt-8 pb-28 md:pb-12 space-y-4 md:space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white leading-tight">Mini Mall</h1>
          <p className="text-sm text-gray-400 mt-1">
            Bay MM12, Merrion Centre
            {record && (
              <span
                className={`ml-2 inline-block px-2.5 py-1 rounded-full text-xs font-bold align-middle
                  ${record.status === 'open' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-ink-600 text-gray-300'}`}
              >
                {record.status === 'open' ? 'Cycle open' : 'Cycle closed'}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasShelf && (
            <button
              onClick={() => setSlotForm({ row: null })}
              className="btn-gold h-11 md:h-10 !py-0 !px-4 text-sm whitespace-nowrap"
            >
              + Bay
            </button>
          )}
          <MonthSelector value={month} onChange={setMonth} />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 md:h-28 rounded-2xl bg-ink-700/40 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <Card className="text-center py-10">
          <p className="text-sm text-red-300">{error}</p>
          <button onClick={() => { setLoading(true); void load(); }} className="mt-3 text-xs text-gold hover:text-gold-light">
            Try again
          </button>
        </Card>
      ) : !hasShelf ? (
        <Card className="text-center py-14">
          <img src="/logo.png" alt="" className="w-16 h-16 rounded-2xl mx-auto opacity-60" />
          <h2 className="font-display text-2xl font-bold text-white mt-4">The shelf is empty</h2>
          <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
            Add your bays and the shelf appears here: position, product, price and both stock
            counts. The form stays open and steps through the bay numbers, so the whole unit is
            one pass.
          </p>
          <button
            onClick={() => setSlotForm({ row: null })}
            className="btn-gold mt-5 text-sm"
          >
            Add the first bay
          </button>
        </Card>
      ) : (
        <>
          {/* Monthly rollup: the verdict first, then what it is made of */}
          <div className="rounded-panel bg-ink-800/60 border border-line px-4 py-5 md:px-6 md:py-6 grid grid-cols-2 md:grid-cols-[1.5fr_0.7fr_1fr_1fr] gap-x-6 gap-y-6 items-end">
            <StatCard
              lead
              label="Net after fee"
              value={formatCurrency(rollup?.net ?? 0)}
              sub={
                rollup?.paid_for_itself === null
                  ? 'Add the shelf fee to judge'
                  : rollup?.paid_for_itself
                    ? 'The bay paid for itself'
                    : 'Below the shelf fee'
              }
              tone={rollup?.paid_for_itself === null ? undefined : rollup?.paid_for_itself ? 'good' : 'bad'}
            />
            <StatCard label="Units sold" value={String(rollup?.units_sold ?? 0)} sub={monthName} />
            <StatCard label="Gross revenue" value={formatCurrency(rollup?.gross_revenue ?? 0)} sub={monthName} />
            <StatCard
              label="Shelf fee"
              value={rollup?.shelf_fee ? formatCurrency(rollup.shelf_fee) : '–'}
              sub={rollup?.shelf_fee ? 'From Expenses' : 'No expense recorded'}
            />
          </div>

          {/* Cycle state */}
          {!record && (
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">No cycle open for {monthName}</h3>
                <p className="text-sm text-gray-400 mt-0.5 max-w-xl">
                  Opening a cycle snapshots today’s display and back-stock counts as the month’s
                  opening position. Sold units are derived from there.
                </p>
              </div>
              {month <= currentMonth() && (
                <button
                  onClick={startCycle}
                  disabled={openingCycle}
                  className="btn-gold !py-2.5 text-sm disabled:opacity-50"
                >
                  {openingCycle ? 'Opening…' : `Open ${monthName} cycle`}
                </button>
              )}
            </Card>
          )}
          {record?.status === 'open' && (
            <Card className="flex flex-wrap items-center justify-between gap-3 !py-3.5">
              <p className="text-sm text-gray-300">
                Sold figures are provisional, derived against the live shelf until you close the
                month with a physical count.
              </p>
              <button
                onClick={() => setClosing(true)}
                className="btn-outline !py-2.5 !px-4 text-sm whitespace-nowrap"
              >
                Close {monthName}…
              </button>
            </Card>
          )}

          {/* Restock alerts */}
          {flagged.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {flagged.map((p) => (
                <button
                  key={p.product_id}
                  onClick={() => setSelected(p)}
                  className={`shrink-0 flex items-center gap-2 px-3.5 h-11 rounded-full text-sm
                    ${p.flag === 'restock'
                      ? 'bg-cobalt/20 text-ice'
                      : 'bg-red-400/15 text-red-200'}`}
                >
                  <span className="tabular-nums text-xs opacity-75">{p.bay_code}</span>
                  <span className="font-bold">{p.name}</span>
                  <span className="opacity-85">{p.flag === 'restock' ? 'restock' : 'print'}</span>
                </button>
              ))}
            </div>
          )}

          {/* The shelf */}
          <Card>
            <ShelfHeatmap
              slots={data!.slots}
              products={data!.products}
              monthName={monthName}
              onSelect={setSelected}
            />
          </Card>

          {/* Back of shop */}
          <Card>
            <BackRoom
              rows={data!.back_room}
              stock={data!.stock}
              onPutOut={putOut}
              onAssignBay={assignBay}
              onAdd={() => setBackStockForm({ row: null })}
              onEditQty={(row) => setBackStockForm({ row })}
            />
          </Card>

          {/* Sell-through ranking */}
          <Card>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-white">Sell-through</h2>
              <span className="text-xs text-gray-400">sold ÷ available, best to worst</span>
            </div>
            <SellThroughBars products={data!.products} />
          </Card>

          {/* Stock detail */}
          <Card className="!p-0 overflow-hidden">
            <div className="p-4 md:p-6 pb-0 md:pb-0 flex items-baseline justify-between">
              <h2 className="font-display text-lg font-bold text-white">Stock</h2>
              <span className="text-xs text-gray-400">Tap a row for actions</span>
            </div>
            {/* Mobile: cards */}
            <div className="md:hidden divide-y divide-line mt-3">
              {data!.products.map((p) => (
                <button
                  key={p.product_id}
                  onClick={() => setSelected(p)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-ink-700/40"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white truncate">{p.name}</span>
                      {p.flag && (
                        <span className={`shrink-0 w-2 h-2 rounded-full ${p.flag === 'restock' ? 'bg-gold' : 'bg-red-400'}`} />
                      )}
                    </div>
                    <span className="text-2xs tabular-nums text-gray-600">
                      {p.bay_code}
                      {p.colour ? `, ${p.colour}` : ''}
                      {p.price !== null ? `, ${formatCurrency(p.price)}` : ''}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-sm text-white tabular-nums">{p.total_qty}</span>
                    <span className="block text-2xs text-gray-500 tabular-nums">
                      {p.display_qty} out, {p.back_qty} back
                    </span>
                  </div>
                  <div className="text-right shrink-0 w-14">
                    <span className="block text-sm text-gold tabular-nums">{p.units_sold ?? '–'}</span>
                    <span className="block text-2xs text-gray-500">sold</span>
                  </div>
                </button>
              ))}
            </div>
            {/* Desktop: table */}
            <div className="hidden md:block overflow-x-auto mt-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-2xs text-gray-500">
                    {['Bay', 'Product', 'Colour', 'Price', 'Display', 'Back', 'Total', 'Sold', 'Revenue', 'Sell-through', ''].map((h) => (
                      <th key={h} className="text-left font-medium px-6 py-2 first:pl-6 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data!.products.map((p) => (
                    <tr
                      key={p.product_id}
                      onClick={() => setSelected(p)}
                      className="cursor-pointer hover:bg-ink-700/30 transition-colors"
                    >
                      <td className="px-6 py-2.5 tabular-nums text-xs text-gray-500">{p.bay_code}</td>
                      <td className="px-6 py-2.5 text-gray-200">
                        {p.name}
                        {p.not_for_sale && <span className="ml-2 text-2xs text-gray-500">not for sale</span>}
                      </td>
                      <td className="px-6 py-2.5 text-gray-400 text-xs">{p.colour ?? '–'}</td>
                      <td className="px-6 py-2.5 tabular-nums text-gray-300">
                        {p.price !== null ? formatCurrency(p.price) : '–'}
                      </td>
                      <td className="px-6 py-2.5 tabular-nums text-gray-200">{p.display_qty}</td>
                      <td className="px-6 py-2.5 tabular-nums text-gray-200">{p.back_qty}</td>
                      <td className="px-6 py-2.5 tabular-nums text-white">{p.total_qty}</td>
                      <td className="px-6 py-2.5 tabular-nums text-gold">{p.units_sold ?? '–'}</td>
                      <td className="px-6 py-2.5 tabular-nums text-gray-200">
                        {p.units_sold !== null ? formatCurrency(p.revenue) : '–'}
                      </td>
                      <td className="px-6 py-2.5 tabular-nums text-gray-300">
                        {p.sell_through !== null ? `${Math.round(p.sell_through * 100)}%` : '–'}
                      </td>
                      <td className="px-6 py-2.5">
                        {p.flag && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-2xs font-medium
                              ${p.flag === 'restock' ? 'bg-gold/10 text-gold' : 'bg-red-400/10 text-red-300'}`}
                          >
                            {p.flag === 'restock' ? 'Restock' : 'Needs printing'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {selected && (
        <ProductSheet
          product={selected}
          onClose={() => setSelected(null)}
          onChanged={() => void load()}
          onEdit={(row) => { setSelected(null); setSlotForm({ row }); }}
        />
      )}
      {slotForm && (
        <SlotForm
          editing={slotForm.row}
          preset={slotForm.preset}
          slots={data?.slots ?? []}
          slotsPerTier={slotsPerTier}
          onClose={() => setSlotForm(null)}
          onChanged={() => void load()}
        />
      )}
      {backStockForm && (
        <BackStockForm
          editing={backStockForm.row}
          onClose={() => setBackStockForm(null)}
          onChanged={() => void load()}
        />
      )}
      {closing && record && (
        <CloseMonthSheet
          month={record}
          monthName={monthName}
          products={data!.products}
          onClose={() => setClosing(false)}
          onChanged={() => void load()}
        />
      )}
    </motion.div>
  );
}
