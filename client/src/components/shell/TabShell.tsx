import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { spring } from '../ui/motion';

// The three-tab application shell. Desktop: a fixed top bar with the
// ForgeRealm mark and tabs. Mobile: a fixed bottom tab bar (thumb-reachable,
// because the Mini Mall stock views get used one-handed in front of the shelf),
// plus a slim brand bar on top for the non-POS areas (POS has its own header).

const TABS = [
  {
    key: 'pos',
    label: 'Point of Sale',
    short: 'POS',
    to: '/',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 4.6A1 1 0 005.6 19H19M9 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z" />
      </svg>
    ),
  },
  {
    key: 'mini-mall',
    label: 'Mini Mall',
    short: 'Mini Mall',
    to: '/mini-mall',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16M4 9h16M4 14h16M4 19h16M7 4v15M17 4v15" />
      </svg>
    ),
  },
  {
    key: 'expenses',
    label: 'Expenses',
    short: 'Expenses',
    to: '/expenses',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-2.2 0-4 .9-4 2s1.8 2 4 2 4 .9 4 2-1.8 2-4 2m0-8c1.66 0 3.06.5 3.66 1.2M12 8V6m0 10v2m0-12c-1.66 0-3.06.5-3.66 1.2M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

export function activeTabKey(pathname: string): string {
  if (pathname.startsWith('/mini-mall')) return 'mini-mall';
  if (pathname.startsWith('/expenses')) return 'expenses';
  return 'pos';
}

export default function TabShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = activeTabKey(location.pathname);

  return (
    <>
      {/* Desktop top bar */}
      <header className="hidden md:flex fixed top-0 inset-x-0 h-14 z-[60] items-center gap-6 px-5 bg-ink-900/85 backdrop-blur-xl border-b border-line">
        <button onClick={() => navigate('/')} className="flex items-center gap-2.5 shrink-0 pr-2">
          <img src="/logo.png" alt="" className="w-8 h-8 rounded-[10px] object-cover ring-1 ring-line-strong" />
          <span className="font-display text-[1.05rem] font-bold text-white leading-none">
            ForgeRealm Anvil
          </span>
        </button>
        <nav className="flex items-center gap-1" aria-label="Areas">
          {TABS.map((tab) => {
            const isActive = active === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => navigate(tab.to)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-9 px-3.5 flex items-center gap-2 rounded-full text-sm font-semibold
                  ${isActive ? 'text-white' : 'text-gray-400 hover:text-gray-100'}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-full bg-ink-600/80 ring-1 ring-line-strong"
                    transition={spring.snap}
                  />
                )}
                <span className={`relative ${isActive ? 'text-gold' : ''}`}>{tab.icon}</span>
                <span className="relative">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Mobile brand bar, only for areas that do not bring their own header */}
      {active !== 'pos' && (
        <header className="md:hidden fixed top-0 inset-x-0 z-40 h-14 bg-ink-900/85 backdrop-blur-xl border-b border-line px-4 flex items-center gap-2.5">
          <img src="/logo.png" alt="" className="w-8 h-8 rounded-[10px] object-cover ring-1 ring-line-strong" />
          <span className="font-display text-lg font-bold text-white">
            ForgeRealm Anvil
          </span>
        </header>
      )}

      {/* Mobile bottom tab bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-[60] bg-ink-900/90 backdrop-blur-xl border-t border-line flex px-2 pt-1.5"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.375rem)' }}
        aria-label="Areas"
      >
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => navigate(tab.to)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 h-[3.25rem] flex flex-col items-center justify-center gap-0.5 rounded-2xl
                ${isActive ? 'text-white' : 'text-gray-500 active:text-gray-200'}`}
            >
              {isActive && (
                <motion.span
                  layoutId="tab-pill-mobile"
                  className="absolute inset-0 rounded-2xl bg-ink-600/70 ring-1 ring-line-strong"
                  transition={spring.snap}
                />
              )}
              <span className={`relative ${isActive ? 'text-gold' : ''}`}>{tab.icon}</span>
              <span className="relative text-xs font-semibold leading-none">{tab.short}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
