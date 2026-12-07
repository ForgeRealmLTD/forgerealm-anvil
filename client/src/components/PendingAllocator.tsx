import { useCallback, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { spring } from './ui/motion';
import { apiGet, apiPost } from '../utils/api';
import { usePolling } from '../utils/usePolling';
import { formatCurrency } from '../utils/currency';
import type { PendingTransaction, Product } from '../types';

interface Props {
  sessionId: string;
  products: Product[];
  // Called after a successful allocation so the parent can refresh sales/stock.
  onAllocated: () => void;
}

interface CartEntry {
  quantity: number;
  price: number;
}

const amount = (p: PendingTransaction): number => {
  const v = typeof p.amount === 'string' ? parseFloat(p.amount) : p.amount;
  return Number.isFinite(v) ? v : 0;
};

export default function PendingAllocator({ sessionId, products, onAllocated }: Props) {
  const [pending, setPending] = useState<PendingTransaction[]>([]);
  const [showQueue, setShowQueue] = useState(false);
  const [allocating, setAllocating] = useState<PendingTransaction | null>(null);
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await apiGet<PendingTransaction[]>(`/sumup/pending?session_id=${sessionId}`);
      setPending(data);
    } catch {
      // silently keep current list on failure; poller will retry
    }
  }, [sessionId]);

  // Poll for new pending transactions every 10s.
  usePolling(refresh, { intervalMs: 10000, enabled: !!sessionId });

  // Totals across all pending txs.
  const pendingTotal = useMemo(
    () => pending.reduce((sum, p) => sum + amount(p), 0),
    [pending]
  );

  // Cart totals for the active allocation.
  const cartTotal = useMemo(() => {
    let value = 0;
    let units = 0;
    for (const c of Object.values(cart)) {
      value += c.quantity * c.price;
      units += c.quantity;
    }
    return { value, units, lineCount: Object.keys(cart).length };
  }, [cart]);

  const target = allocating ? amount(allocating) : 0;
  const delta = cartTotal.value - target;
  const matches = allocating ? Math.abs(delta) < 0.005 : false;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? products.filter(
          p =>
            p.name.toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q)
        )
      : products;
  }, [products, search]);

  const productCategories = useMemo(() => {
    const cats: Record<string, Product[]> = {};
    for (const p of filteredProducts) {
      const cat = p.category || 'Other';
      if (!cats[cat]) cats[cat] = [];
      cats[cat].push(p);
    }
    return cats;
  }, [filteredProducts]);

  const startAllocating = (p: PendingTransaction) => {
    setAllocating(p);
    setCart({});
    setSearch('');
    setError(null);
    setShowQueue(false);
  };

  const cancelAllocating = () => {
    setAllocating(null);
    setCart({});
    setError(null);
  };

  const addToCart = (p: Product) => {
    setCart(prev => {
      const existing = prev[p.id];
      if (existing) {
        return { ...prev, [p.id]: { ...existing, quantity: existing.quantity + 1 } };
      }
      return {
        ...prev,
        [p.id]: { quantity: 1, price: parseFloat(String(p.default_price)) },
      };
    });
  };

  const decrementCart = (productId: string) => {
    setCart(prev => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return { ...prev, [productId]: { ...existing, quantity: existing.quantity - 1 } };
    });
  };

  const setQty = (productId: string, qty: number) => {
    setCart(prev => {
      if (qty <= 0) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      const existing = prev[productId];
      if (!existing) return prev;
      return { ...prev, [productId]: { ...existing, quantity: qty } };
    });
  };

  const setPrice = (productId: string, price: number) => {
    setCart(prev => {
      const existing = prev[productId];
      if (!existing) return prev;
      return { ...prev, [productId]: { ...existing, price } };
    });
  };

  const dismissPending = async (p: PendingTransaction) => {
    if (!confirm(`Dismiss this £${amount(p).toFixed(2)} SumUp transaction? It will be hidden from the queue.`)) return;
    try {
      await apiPost(`/sumup/dismiss/${p.id}`, {});
      refresh();
    } catch {
      console.error('Failed to dismiss');
    }
  };

  const submitAllocation = async () => {
    if (!allocating || submitting || !matches) return;
    setSubmitting(true);
    setError(null);
    try {
      const items = Object.entries(cart).map(([product_id, item]) => ({
        product_id,
        quantity: item.quantity,
        price_charged: item.price,
      }));
      await apiPost(`/sumup/allocate/${allocating.id}`, { session_id: sessionId, items });
      setAllocating(null);
      setCart({});
      refresh();
      onAllocated();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Allocation failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Render nothing at all when there's no pending work AND we're not in the
  // middle of allocating. Keeps the page clean.
  if (pending.length === 0 && !allocating) return null;

  return (
    <>
      {/* Banner */}
      {pending.length > 0 && !allocating && (
        <motion.button
          type="button"
          onClick={() => setShowQueue(true)}
          className="w-full mb-4 rounded-panel px-4 py-3 flex items-center justify-between gap-3 border border-gold/40 bg-gold/10 text-left hover:bg-gold/15"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring.snap}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="num min-w-[2.5rem] h-10 px-2 rounded-xl bg-gold text-ink-950 text-lg flex items-center justify-center flex-shrink-0">
              {pending.length}
            </span>
            <div className="min-w-0">
              <p className="text-sm text-white font-bold">
                SumUp card transaction{pending.length === 1 ? '' : 's'} pending
              </p>
              <p className="text-sm text-gray-300 mt-0.5">
                {formatCurrency(pendingTotal)} waiting. Tap to allocate
              </p>
            </div>
          </div>
          <svg className="w-5 h-5 text-gold flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </motion.button>
      )}

      {/* Allocation-in-progress strip */}
      {allocating && (
        <motion.div
          className="w-full mb-4 rounded-panel px-4 py-3 flex items-center justify-between gap-3 border border-gold/40 bg-gold/10"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring.snap}
        >
          <div className="min-w-0">
            <p className="text-sm text-white font-bold">
              Allocating SumUp, {formatCurrency(target)}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(allocating.sumup_timestamp).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              {allocating.card_type && `, ${allocating.card_type}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">
              {matches ? '' : delta < 0 ? `Short by ${formatCurrency(-delta)}` : `Over by ${formatCurrency(delta)}`}
            </p>
            <p className={`num text-lg ${matches ? 'text-emerald-300' : delta < 0 ? 'text-orange-300' : 'text-red-300'}`}>
              {formatCurrency(cartTotal.value)}
              {matches && ' ✓'}
            </p>
          </div>
        </motion.div>
      )}

      {/* Queue drawer */}
      <AnimatePresence>
        {showQueue && (
          <motion.div
            className="fixed inset-0 bg-ink-950/75 z-[70] flex items-end md:items-center justify-center p-0 md:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowQueue(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 48 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 48, transition: { duration: 0.16 } }}
              transition={spring.sheet}
              onClick={e => e.stopPropagation()}
              className="glass p-5 w-full max-w-lg max-h-[80vh] flex flex-col rounded-t-sheet md:rounded-sheet"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">Pending SumUp transactions</h3>
                  <p className="text-sm text-gray-400 mt-0.5">
                    {pending.length} waiting, {formatCurrency(pendingTotal)} total
                  </p>
                </div>
                <button onClick={() => setShowQueue(false)} className="w-10 h-10 -mr-2 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/5" aria-label="Close">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="overflow-y-auto flex-1 -mx-1 px-1 divide-y divide-line">
                {[...pending]
                  .sort((a, b) => new Date(a.sumup_timestamp).getTime() - new Date(b.sumup_timestamp).getTime())
                  .map(p => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="num text-xl text-gold leading-tight">{formatCurrency(amount(p))}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(p.sumup_timestamp).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {p.card_type && `, ${p.card_type}`}
                        </p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={() => dismissPending(p)}
                          className="h-10 px-3 rounded-key text-sm font-semibold text-gray-400 hover:text-red-300 hover:bg-red-400/10"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() => startAllocating(p)}
                          className="btn-gold h-10 !py-0 !px-4 text-sm"
                        >
                          Allocate
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Allocation modal */}
      <AnimatePresence>
        {allocating && (
          <motion.div
            className="fixed inset-0 bg-ink-950/80 z-[70] flex items-end md:items-center justify-center p-0 md:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 48 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 48, transition: { duration: 0.16 } }}
              transition={spring.sheet}
              className="glass p-5 w-full max-w-2xl max-h-[92vh] md:max-h-[88vh] flex flex-col rounded-t-sheet md:rounded-sheet"
            >
              {/* Header with target */}
              <div className="flex items-center justify-between mb-3 gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">Allocate SumUp transaction</h3>
                  <p className="text-sm text-gray-400 mt-0.5">
                    {new Date(allocating.sumup_timestamp).toLocaleString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {allocating.card_type && `, ${allocating.card_type}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Target</p>
                  <p className="num text-3xl text-gold leading-none mt-0.5">
                    {formatCurrency(target)}
                  </p>
                </div>
              </div>

              {/* Running total + delta */}
              <div
                className={`rounded-key border px-3.5 py-2.5 mb-3 flex items-center justify-between transition-colors ${
                  matches
                    ? 'border-emerald-400/40 bg-emerald-400/10'
                    : delta < 0
                      ? 'border-orange-400/30 bg-orange-400/10'
                      : 'border-red-400/30 bg-red-400/10'
                }`}
              >
                <span className="text-sm font-medium text-gray-200">
                  {matches ? 'Totals match, ready to record' : delta < 0 ? `Short by ${formatCurrency(-delta)}` : `Over by ${formatCurrency(delta)}`}
                </span>
                <span className={`num text-lg ${matches ? 'text-emerald-300' : delta < 0 ? 'text-orange-300' : 'text-red-300'}`}>
                  {formatCurrency(cartTotal.value)}{matches ? ' ✓' : ''}
                </span>
              </div>

              {/* Cart lines, selected products. flex-shrink-0 so the product
                  grid's flex-1 below doesn't squeeze this section out. */}
              {cartTotal.lineCount > 0 && (
                <div className="flex-shrink-0 mb-3">
                  <p className="text-xs font-medium text-gray-400 mb-1.5">
                    Selected, {cartTotal.lineCount} line{cartTotal.lineCount === 1 ? '' : 's'}, {cartTotal.units} item{cartTotal.units === 1 ? '' : 's'}
                  </p>
                  <div className="max-h-64 overflow-y-auto rounded-key border border-line bg-ink-900/50 divide-y divide-line">
                    {Object.entries(cart).map(([pid, item]) => {
                      const product = products.find(p => p.id === pid);
                      if (!product) return null;
                      return (
                        <div key={pid} className="p-2 flex flex-wrap sm:flex-nowrap items-center gap-x-2 gap-y-1.5">
                          <span className="text-sm font-semibold text-white basis-full sm:basis-0 sm:flex-1 min-w-0 truncate px-1">{product.name}</span>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              onClick={() => decrementCart(pid)}
                              className="w-9 h-9 rounded-lg bg-ink-700 border border-line text-gray-200 text-lg font-bold leading-none"
                              aria-label={`One fewer ${product.name}`}
                            >−</button>
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={e => setQty(pid, Math.max(0, parseInt(e.target.value) || 0))}
                              className="w-11 h-9 !px-1 text-center text-sm font-bold"
                              aria-label={`${product.name} quantity`}
                              min="0"
                            />
                            <button
                              onClick={() => addToCart(product)}
                              className="w-9 h-9 rounded-lg bg-ink-700 border border-line text-gray-200 text-lg font-bold leading-none"
                              aria-label={`One more ${product.name}`}
                            >+</button>
                          </div>
                          <span className="text-xs text-gray-500 flex-shrink-0">×</span>
                          <div className="relative w-[4.5rem] flex-shrink-0">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">£</span>
                            <input
                              type="number"
                              value={item.price}
                              onChange={e => setPrice(pid, parseFloat(e.target.value) || 0)}
                              className="w-full h-9 !pl-5 !pr-1 text-sm font-bold"
                              aria-label={`${product.name} price`}
                              step="0.01"
                              min="0"
                            />
                          </div>
                          <span className="num text-sm text-gold flex-1 sm:flex-none sm:w-16 text-right flex-shrink-0">
                            {formatCurrency(item.quantity * item.price)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Product picker grid */}
              <div className="relative mb-2">
                <input
                  type="text"
                  placeholder="Search products to add..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full h-11 text-[15px]"
                />
              </div>
              <div className="flex-1 overflow-y-auto -mx-1 px-1">
                {Object.entries(productCategories).map(([cat, prods]) => (
                  <div key={cat} className="mb-3">
                    <p className="text-sm font-bold text-gray-300 mb-1.5">{cat}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {prods.map(p => {
                        const inCart = cart[p.id]?.quantity ?? 0;
                        return (
                          <button
                            key={p.id}
                            onClick={() => addToCart(p)}
                            className={`text-left px-3 py-2.5 rounded-key border ${
                              inCart > 0
                                ? 'bg-gold/15 border-gold/60'
                                : 'bg-ink-700/60 border-line hover:border-cobalt-light/50'
                            }`}
                          >
                            <p className="text-sm text-white font-semibold truncate">{p.name}</p>
                            <p className="text-xs text-gold font-bold tabular-nums mt-0.5">
                              {formatCurrency(parseFloat(String(p.default_price)))}
                              {inCart > 0 && <span className="text-white ml-1.5">×{inCart}</span>}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {Object.keys(productCategories).length === 0 && (
                  <p className="text-sm text-gray-400 py-4">
                    No products match "{search}"
                  </p>
                )}
              </div>

              {error && <p className="text-sm text-red-300 mt-2">{error}</p>}

              {/* Actions */}
              <div className="flex gap-2 mt-3 pt-3 border-t border-line">
                <button
                  onClick={cancelAllocating}
                  disabled={submitting}
                  className="btn-outline flex-1 h-12 !py-0 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={submitAllocation}
                  disabled={submitting || !matches}
                  className="btn-gold flex-[2] h-12 !py-0 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Recording…' : matches ? `Record ${cartTotal.lineCount} sale${cartTotal.lineCount === 1 ? '' : 's'}` : 'Match the total first'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
