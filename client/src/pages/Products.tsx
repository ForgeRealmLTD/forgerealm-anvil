import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { apiGet, apiPost, apiPatch, apiDelete } from '../utils/api';
import { formatCurrency } from '../utils/currency';
import { usePolling } from '../utils/usePolling';
import type { Product } from '../types';
import PageTransition from '../components/PageTransition';
import HomeButton from '../components/HomeButton';

interface ProductForm {
  name: string;
  default_price: string;
  category: string;
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>({ name: '', default_price: '', category: '' });
  const [loading, setLoading] = useState(true);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryWrapRef = useRef<HTMLDivElement>(null);
  const categoryPopoverRef = useRef<HTMLDivElement>(null);
  const [categoryPopoverStyle, setCategoryPopoverStyle] = useState<React.CSSProperties>({});

  // Position the portaled dropdown directly under the input, and reposition
  // on scroll/resize. Uses `position: fixed` since it lives on document.body.
  useEffect(() => {
    if (!categoryOpen) return;
    const update = () => {
      const input = categoryWrapRef.current?.querySelector('input');
      if (!input) return;
      const rect = input.getBoundingClientRect();
      setCategoryPopoverStyle({
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [categoryOpen]);

  // Close the category dropdown when clicking outside the input wrap AND
  // outside the portaled popover.
  useEffect(() => {
    if (!categoryOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      const inWrap = categoryWrapRef.current?.contains(t);
      const inPopover = categoryPopoverRef.current?.contains(t);
      if (!inWrap && !inPopover) setCategoryOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [categoryOpen]);

  const refresh = useCallback(async () => {
    try {
      const data = await apiGet<Product[]>('/products');
      setProducts(data);
    } catch {
      // leave existing list in place on failure
    } finally {
      setLoading(false);
    }
  }, []);

  // Products change rarely, 15s poll is more than enough.
  usePolling(refresh, { intervalMs: 15000 });

  const resetForm = () => {
    setForm({ name: '', default_price: '', category: '' });
    setShowNew(false);
    setEditingId(null);
    setCategoryOpen(false);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.default_price) return;

    const body = {
      name: form.name.trim(),
      default_price: parseFloat(form.default_price),
      category: form.category.trim() || null,
    };

    if (editingId) {
      try {
        const updated = await apiPatch<Product>(`/products/${editingId}`, body);
        setProducts(prev => prev.map(p => p.id === editingId ? updated : p));
        resetForm();
      } catch {
        // error
      }
    } else {
      try {
        const created = await apiPost<Product>('/products', body);
        setProducts(prev => [...prev, created]);
        resetForm();
      } catch {
        // error
      }
    }
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      default_price: product.default_price.toString(),
      category: product.category || '',
    });
    setShowNew(true);
  };

  const deleteProduct = async (productId: string) => {
    if (!confirm('Delete this product? It cannot be deleted if it has sales.')) return;
    try {
      await apiDelete(`/products/${productId}`);
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Cannot delete product with existing sales');
    }
  };

  // Distinct existing categories, for the datalist dropdown on the form.
  const existingCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      const c = (p.category || '').trim();
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  // Group by category
  const categories: Record<string, Product[]> = {};
  products.forEach(p => {
    const cat = p.category || 'Other';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(p);
  });

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-4 py-6 md:px-8 pb-28 md:pb-12">
        {/* Home Button */}
        <div className="mb-4">
          <HomeButton />
        </div>

        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white leading-tight">Product Catalog</h1>
            <p className="text-gray-400 text-sm mt-1">{products.length} products</p>
          </div>
          <motion.button
            onClick={() => { resetForm(); setShowNew(true); }}
            className="btn-gold text-sm !px-4 !py-2.5 flex items-center gap-2 whitespace-nowrap"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Product
          </motion.button>
        </div>

        {/* Add/Edit Form */}
        <AnimatePresence>
          {showNew && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
              onSubmit={saveProduct}
            >
              <div className="card mb-6 space-y-3">
                <h3 className="font-display text-xl font-bold text-white">
                  {editingId ? 'Edit Product' : 'New Product'}
                </h3>
                <input
                  type="text"
                  placeholder="Product name"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full"
                  autoFocus
                />
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <label className="text-sm font-medium text-gray-300 block mb-1.5">Default Price</label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={form.default_price}
                      onChange={e => setForm({ ...form, default_price: e.target.value })}
                      className="w-full"
                      step="0.01"
                      min="0"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-sm font-medium text-gray-300 block mb-1.5">
                      Category
                      {existingCategories.length > 0 && (
                        <span className="hidden sm:inline text-gray-500 font-normal ml-1">
                          (pick or type a new one)
                        </span>
                      )}
                    </label>
                    <div ref={categoryWrapRef} className="relative">
                      <input
                        type="text"
                        placeholder="e.g. Miniatures"
                        value={form.category}
                        onChange={e => {
                          setForm({ ...form, category: e.target.value });
                          setCategoryOpen(true);
                        }}
                        onFocus={() => setCategoryOpen(true)}
                        onKeyDown={e => {
                          if (e.key === 'Escape') setCategoryOpen(false);
                        }}
                        className="w-full !pr-9"
                        autoComplete="off"
                      />
                      {existingCategories.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setCategoryOpen(o => !o)}
                          className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white w-9 h-9 flex items-center justify-center"
                          aria-label="Toggle category list"
                          tabIndex={-1}
                        >
                          <svg
                            className={`w-4 h-4 transition-transform duration-200 ${categoryOpen ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn-gold flex-1">
                    {editingId ? 'Update' : 'Add Product'}
                  </button>
                  <button type="button" onClick={resetForm} className="btn-outline flex-1">Cancel</button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Product list: one divided panel per category, flowing in two columns */}
        <div className="md:columns-2 md:gap-6">
          {Object.entries(categories).sort(([a], [b]) => a.localeCompare(b)).map(([cat, prods]) => (
            <section key={cat} className="mb-6 break-inside-avoid">
              <h2 className="font-display text-lg font-bold text-white mb-2 px-1 flex items-baseline gap-2">
                {cat}
                <span className="text-sm font-sans font-medium text-gray-500 tabular-nums">{prods.length}</span>
              </h2>
              <div className="rounded-panel bg-ink-800/60 border border-line divide-y divide-line overflow-hidden">
                {prods.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 pl-4 pr-2 min-h-[3.25rem] group hover:bg-ink-700/40">
                    <p className="flex-1 min-w-0 truncate text-[15px] font-semibold text-gray-100">{p.name}</p>
                    <p className="num text-base text-gold shrink-0">{formatCurrency(parseFloat(String(p.default_price)))}</p>
                    <div className="flex shrink-0 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEdit(p)}
                        className="w-10 h-10 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
                        aria-label={`Edit ${p.name}`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.4-9.4a2 2 0 112.8 2.8L11 15l-4 1 1-4 9.6-9.4z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="w-10 h-10 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-300 hover:bg-red-400/10"
                        aria-label={`Delete ${p.name}`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.9 12.1A2 2 0 0116.1 21H7.9a2 2 0 01-2-1.9L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-3 text-gray-500 py-8">
            <motion.div
              className="w-2 h-2 rounded-full bg-gold/50"
              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
            Loading...
          </div>
        )}
        {!loading && products.length === 0 && (
          <div className="py-12">
            <p className="font-display text-2xl font-bold text-white">No products yet</p>
            <p className="text-sm text-gray-400 mt-1">Add your first product and it shows up on the till straight away.</p>
          </div>
        )}
      </div>

      {/* Category dropdown, portaled to body so it escapes the form's
          `overflow-hidden` clipping and can extend beyond the card. */}
      {createPortal(
        <AnimatePresence>
          {categoryOpen && existingCategories.length > 0 && (() => {
            const q = form.category.trim().toLowerCase();
            const filtered = q
              ? existingCategories.filter(c => c.toLowerCase().includes(q))
              : existingCategories;
            return (
              <motion.div
                ref={categoryPopoverRef}
                style={{ ...categoryPopoverStyle, zIndex: 60 }}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="rounded-xl bg-ink-700 border border-line-strong shadow-float max-h-56 overflow-y-auto"
              >
                {filtered.length === 0 ? (
                  <p className="text-sm text-gray-400 px-3 py-2.5">
                    "{form.category}" is a new category. It'll be added when you save.
                  </p>
                ) : (
                  filtered.map(c => {
                    const isSelected = c.toLowerCase() === form.category.trim().toLowerCase();
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setForm(prev => ({ ...prev, category: c }));
                          setCategoryOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 text-sm font-medium flex items-center justify-between ${
                          isSelected
                            ? 'bg-cobalt/25 text-white'
                            : 'text-gray-200 hover:bg-ink-600'
                        }`}
                      >
                        <span>{c}</span>
                        {isSelected && (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>
                    );
                  })
                )}
              </motion.div>
            );
          })()}
        </AnimatePresence>,
        document.body
      )}
    </PageTransition>
  );
}
