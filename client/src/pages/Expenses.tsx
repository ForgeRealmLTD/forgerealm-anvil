import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { apiGet, apiDelete, apiPatch } from '../utils/api';
import { formatCurrency } from '../utils/currency';
import { useMonth, monthLabel, shiftMonth } from '../utils/useMonth';
import MonthSelector from '../components/MonthSelector';
import CategoryBars from '../components/expenses/CategoryBars';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import TrendBars from '../components/expenses/TrendBars';
import ExpenseForm from '../components/expenses/ExpenseForm';
import type { Expense, ExpenseCategory, ExpensesSummary, RecurringExpense } from '../types-anvil';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-panel bg-ink-800/60 border border-line p-4 md:p-6 ${className}`}>
      {children}
    </div>
  );
}

const CHANNEL_LABELS: Record<string, string> = {
  mini_mall: 'Mini Mall',
  kirkgate: 'Kirkgate',
  artsmix: 'Artsmix',
  general: '',
};

export default function Expenses() {
  const [month, setMonth] = useMonth();
  const [summary, setSummary] = useState<ExpensesSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [showRecurring, setShowRecurring] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [sum, list, cats, rec] = await Promise.all([
        apiGet<ExpensesSummary>(`/expenses/summary?month=${month}`),
        apiGet<Expense[]>(`/expenses?month=${month}`),
        apiGet<ExpenseCategory[]>('/expenses/categories'),
        apiGet<RecurringExpense[]>('/expenses/recurring'),
      ]);
      setSummary(sum);
      setExpenses(list);
      setCategories(cats);
      setRecurring(rec);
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

  const removeExpense = async (id: string) => {
    if (!window.confirm('Delete this expense?')) return;
    await apiDelete(`/expenses/${id}`);
    void load();
  };

  const toggleRecurring = async (r: RecurringExpense) => {
    await apiPatch(`/expenses/recurring/${r.id}`, { active: !r.active });
    void load();
  };

  const monthName = monthLabel(month);
  const prevMonthName = monthLabel(shiftMonth(month, -1));
  const totals = summary?.totals;
  const spendingLess = (totals?.delta ?? 0) <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex-1 min-w-0 w-full max-w-5xl mx-auto px-4 md:px-8 pt-16 md:pt-8 pb-28 md:pb-12 space-y-4 md:space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white leading-tight">Expenses</h1>
          <p className="text-sm text-gray-400 mt-1">Every pound out, by month</p>
        </div>
        <MonthSelector value={month} onChange={setMonth} />
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 rounded-2xl bg-ink-700/40 animate-pulse" />
          <div className="h-64 rounded-2xl bg-ink-700/40 animate-pulse" />
        </div>
      ) : error ? (
        <Card className="text-center py-10">
          <p className="text-sm text-red-300">{error}</p>
          <button onClick={() => { setLoading(true); void load(); }} className="mt-3 text-xs text-gold hover:text-gold-light">
            Try again
          </button>
        </Card>
      ) : (
        <>
          {/* Headline and trend: this month's total, set against the year */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 md:gap-6">
            <Card className="flex flex-col justify-between gap-6">
              <div>
                <span className="block text-sm font-medium text-gray-400">
                  Total spend, {monthName}
                </span>
                <AnimatedNumber
                  value={totals?.this_month ?? 0}
                  format={formatCurrency}
                  className="block num text-5xl md:text-6xl text-white mt-2 leading-none"
                />
              </div>
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold tabular-nums
                    ${spendingLess ? 'bg-emerald-400/10 text-emerald-300' : 'bg-gold/10 text-gold'}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d={spendingLess ? 'M19 14l-7 7m0 0l-7-7m7 7V3' : 'M5 10l7-7m0 0l7 7m-7-7v18'} />
                  </svg>
                  {formatCurrency(Math.abs(totals?.delta ?? 0))}
                  {totals?.delta_pct !== null && totals?.delta_pct !== undefined && (
                    <span className="opacity-75">({Math.abs(totals.delta_pct)}%)</span>
                  )}
                </div>
                <span className="block text-sm text-gray-400 mt-2">
                  vs {prevMonthName}, {formatCurrency(totals?.last_month ?? 0)}
                </span>
              </div>
            </Card>

            {/* 12-month trend */}
            <Card>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-white">Twelve months</h2>
                <span className="text-xs text-gray-400">total spend per month</span>
              </div>
              <TrendBars summary={summary!} />
            </Card>
          </div>

          {/* This month vs last, by category */}
          <Card>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-white">By category</h2>
              <span className="text-xs text-gray-400">{monthName} vs {prevMonthName}</span>
            </div>
            <CategoryBars summary={summary!} monthName={monthName} prevMonthName={prevMonthName} />
          </Card>

          {/* Ledger */}
          <Card className="!p-0 overflow-hidden">
            <div className="p-4 md:p-6 pb-2 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">{monthName} ledger</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowRecurring((v) => !v)}
                  className={`h-10 px-3.5 rounded-key border text-sm font-semibold whitespace-nowrap
                    ${showRecurring ? 'border-cobalt-light/60 text-white bg-cobalt/20' : 'border-line text-gray-300 hover:text-white bg-ink-700/50'}`}
                >
                  Recurring ({recurring.filter((r) => r.active).length})
                </button>
                <button
                  onClick={() => { setEditing(null); setFormOpen(true); }}
                  className="btn-gold h-10 !py-0 !px-4 text-sm whitespace-nowrap"
                >
                  + Add
                </button>
              </div>
            </div>

            {showRecurring && (
              <div className="mx-4 md:mx-6 mb-3 rounded-2xl border border-line bg-ink-900/50 divide-y divide-line">
                {recurring.length === 0 && (
                  <p className="text-sm text-gray-400 p-3">
                    No recurring expenses yet. Tick “Repeats monthly” when adding one.
                  </p>
                )}
                {recurring.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 p-3">
                    <div className="flex-1 min-w-0">
                      <span className={`block text-sm font-medium truncate ${r.active ? 'text-gray-100' : 'text-gray-500 line-through'}`}>
                        {r.description}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {r.category_name}, day {r.day_of_month}
                        {CHANNEL_LABELS[r.channel] ? `, ${CHANNEL_LABELS[r.channel]}` : ''}
                      </span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-gray-200">{formatCurrency(Number(r.amount))}/mo</span>
                    <button
                      onClick={() => void toggleRecurring(r)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-full border
                        ${r.active
                          ? 'border-emerald-400/40 text-emerald-300 hover:bg-emerald-400/10'
                          : 'border-line text-gray-400 hover:text-gray-200'}`}
                    >
                      {r.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {expenses.length === 0 ? (
              <div className="flex items-center gap-4 py-10 px-4 md:px-6">
                <img src="/logo.png" alt="" className="w-14 h-14 rounded-2xl opacity-80 ring-1 ring-line-strong" />
                <p className="text-base text-gray-300">Nothing spent in {monthName}. The owl approves.</p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {expenses.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 px-4 md:px-6 py-3 group">
                    <div className="w-9 text-center shrink-0">
                      <span className="block num text-lg text-gray-400">
                        {new Date(e.date).getDate()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[15px] font-semibold text-gray-100 truncate">{e.description}</span>
                        {e.kind === 'asset' && (
                          <span className="shrink-0 px-2 py-0.5 rounded-full text-2xs font-bold bg-ink-600 text-gray-200">Asset</span>
                        )}
                        {e.kind === 'recurring_instance' && (
                          <span className="shrink-0 px-2 py-0.5 rounded-full text-2xs font-bold bg-cobalt/25 text-ice" title="Repeats monthly">↻</span>
                        )}
                      </div>
                      <span className="block text-xs text-gray-500 truncate mt-0.5">
                        {e.category_name}
                        {e.vendor ? `, ${e.vendor}` : ''}
                        {CHANNEL_LABELS[e.channel] ? `, ${CHANNEL_LABELS[e.channel]}` : ''}
                        {e.receipt_ref ? `, #${e.receipt_ref}` : ''}
                      </span>
                    </div>
                    <span className="num text-base text-white shrink-0">
                      {formatCurrency(Number(e.amount))}
                    </span>
                    <div className="flex shrink-0 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
                      <button
                        onClick={() => { setEditing(e); setFormOpen(true); }}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/5" aria-label="Edit"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.4-9.4a2 2 0 112.8 2.8L11 15l-4 1 1-4 9.6-9.4z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => void removeExpense(e.id)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-300 hover:bg-red-400/10" aria-label="Delete"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.9 12.1A2 2 0 0116.1 21H7.9a2 2 0 01-2-1.9L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {formOpen && (
        <ExpenseForm
          categories={categories}
          editing={editing}
          defaultMonth={month}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onChanged={() => void load()}
        />
      )}
    </motion.div>
  );
}
