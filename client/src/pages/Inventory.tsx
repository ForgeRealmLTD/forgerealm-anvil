import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { apiGet, apiPut } from '../utils/api';
import type { GlobalStockItem } from '../types';
import PageTransition from '../components/PageTransition';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import HomeButton from '../components/HomeButton';

export default function Inventory() {
  const [items, setItems] = useState<GlobalStockItem[]>([]);
  const [form, setForm] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiGet<GlobalStockItem[]>('/global-stock');
      setItems(data);
      // Seed the editable form from the store quantities.
      const next: Record<string, number> = {};
      for (const it of data) next[it.product_id] = parseInt(String(it.quantity)) || 0;
      setForm(next);
    } catch {
      // leave existing state in place on failure
    } finally {
      setLoading(false);
    }
  }, []);

  // Load once on mount. We deliberately don't poll here, this is an editable
  // grid, and a background refresh would clobber in-progress edits.
  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const payload = Object.entries(form).map(([product_id, quantity]) => ({ product_id, quantity }));
      const updated = await apiPut<GlobalStockItem[]>('/global-stock', { items: payload });
      setItems(updated);
      const next: Record<string, number> = {};
      for (const it of updated) next[it.product_id] = parseInt(String(it.quantity)) || 0;
      setForm(next);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      // error
    } finally {
      setSaving(false);
    }
  };

  const dirty = useMemo(
    () => items.some(it => (form[it.product_id] ?? 0) !== (parseInt(String(it.quantity)) || 0)),
    [items, form]
  );

  const totalUnits = useMemo(
    () => items.reduce((sum, it) => sum + (form[it.product_id] ?? (parseInt(String(it.quantity)) || 0)), 0),
    [items, form]
  );

  const matches = (it: GlobalStockItem): boolean => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      it.product_name.toLowerCase().includes(q) ||
      (it.product_category || '').toLowerCase().includes(q)
    );
  };

  // Group by category for display.
  const categories: Record<string, GlobalStockItem[]> = {};
  items.filter(matches).forEach(it => {
    const cat = it.product_category || 'Other';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(it);
  });
  const matchCount = Object.values(categories).reduce((n, arr) => n + arr.length, 0);

  const setQty = (id: string, qty: number) =>
    setForm(f => ({ ...f, [id]: Math.max(0, qty) }));

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 py-6 md:px-8">
        <div className="mb-4">
          <HomeButton />
        </div>

        {/* Header */}
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white leading-tight">Inventory</h1>
            <p className="text-gray-400 text-sm mt-1 max-w-sm">
              Shared stock across every stall. Sales anywhere draw it down live.
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <AnimatedNumber value={totalUnits} format={(n) => String(Math.round(n))} className="block num text-4xl md:text-5xl text-white leading-none" />
            <p className="text-gray-400 text-sm mt-1">units in stock</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search inventory..."
            className="w-full !pl-10 !pr-10 h-12 text-[15px]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white w-9 h-9 flex items-center justify-center"
              aria-label="Clear search"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 text-gray-500 py-12">
            <motion.div
              className="w-2 h-2 rounded-full bg-gold/50"
              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
            Loading...
          </div>
        ) : items.length === 0 ? (
          <div className="py-12">
            <p className="font-display text-2xl font-bold text-white">No products yet</p>
            <p className="text-sm text-gray-400 mt-1">Add products first, then set their stock here.</p>
          </div>
        ) : (
          <>
            {search && matchCount === 0 && (
              <p className="text-gray-400 text-sm py-6">No products match "{search}"</p>
            )}
            <div className="space-y-6 pb-40 md:pb-24">
              {Object.entries(categories).sort(([a], [b]) => a.localeCompare(b)).map(([cat, prods]) => (
                <div key={cat}>
                  <h2 className="font-display text-lg font-bold text-white mb-2 px-1">{cat}</h2>
                  <div className="rounded-panel bg-ink-800/60 border border-line divide-y divide-line overflow-hidden">
                    {prods.map(it => (
                      <div key={it.product_id} className="flex items-center justify-between gap-3 py-2 pl-4 pr-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-semibold text-gray-100 truncate">{it.product_name}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <motion.button
                            type="button"
                            onClick={() => setQty(it.product_id, (form[it.product_id] || 0) - 1)}
                            className="w-10 h-10 rounded-key bg-ink-700 border border-line text-gray-200 text-xl font-bold leading-none hover:border-cobalt-light/60 hover:text-white"
                            aria-label={`One fewer ${it.product_name}`}
                          >−</motion.button>
                          <input
                            type="number"
                            value={form[it.product_id] ?? 0}
                            onChange={e => setQty(it.product_id, parseInt(e.target.value) || 0)}
                            className={`w-16 h-10 !px-1 text-center num text-base ${(form[it.product_id] ?? 0) === 0 ? '!text-red-300' : ''}`}
                            aria-label={`${it.product_name} quantity`}
                            min="0"
                          />
                          <motion.button
                            type="button"
                            onClick={() => setQty(it.product_id, (form[it.product_id] || 0) + 1)}
                            className="w-10 h-10 rounded-key bg-ink-700 border border-line text-gray-200 text-xl font-bold leading-none hover:border-cobalt-light/60 hover:text-white"
                            aria-label={`One more ${it.product_name}`}
                          >+</motion.button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Sticky save bar */}
            <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+4rem)] md:bottom-0 left-0 right-0 md:left-72 z-30 bg-ink-900 border-t border-line px-4 py-3">
              <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
                <span className={`text-sm font-medium ${dirty && !saved ? 'text-gold' : 'text-gray-400'}`}>
                  {saved ? (
                    <span className="text-emerald-300 font-bold">Saved</span>
                  ) : dirty ? (
                    'Unsaved changes'
                  ) : (
                    'Up to date'
                  )}
                </span>
                <motion.button
                  onClick={save}
                  disabled={saving || !dirty}
                  className="btn-gold text-sm !px-6 disabled:opacity-40"
                >
                  {saving ? 'Saving...' : 'Save Stock'}
                </motion.button>
              </div>
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
}
