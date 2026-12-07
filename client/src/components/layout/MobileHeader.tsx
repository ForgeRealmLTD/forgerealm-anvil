import { useNavigate, useLocation } from 'react-router-dom';

interface MobileHeaderProps {
  onToggleSidebar: () => void;
}

export default function MobileHeader({ onToggleSidebar }: MobileHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <header className="md:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-ink-900/85 backdrop-blur-xl border-b border-line px-2 flex items-center">
      <button
        onClick={onToggleSidebar}
        className="w-11 h-11 flex items-center justify-center rounded-key text-gray-300 hover:text-white active:bg-white/5"
        aria-label="Toggle sidebar"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7} d="M4 7h16M4 12h10M4 17h16" />
        </svg>
      </button>
      <button
        onClick={() => navigate('/')}
        className="flex-1 flex items-center justify-center gap-2.5"
      >
        <img src="/logo.png" alt="ForgeRealm" className="w-8 h-8 rounded-[10px] object-cover ring-1 ring-line-strong" />
        <h1 className="font-display text-lg font-bold text-white leading-none">ForgeRealm</h1>
      </button>
      {!isHome ? (
        <button
          onClick={() => navigate('/')}
          className="w-11 h-11 flex items-center justify-center rounded-key text-gray-300 hover:text-white active:bg-white/5"
          aria-label="Go home"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </button>
      ) : (
        <div className="w-11" />
      )}
    </header>
  );
}
