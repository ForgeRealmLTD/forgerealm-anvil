import { useState, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SessionsProvider } from './contexts/SessionsContext';
import Sidebar from './components/layout/Sidebar';
import MobileHeader from './components/layout/MobileHeader';
import TabShell from './components/shell/TabShell';
import Welcome from './pages/Welcome';
import SessionView from './pages/SessionView';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import MiniMall from './pages/MiniMall';
import Expenses from './pages/Expenses';
import Login from './pages/Login';
import OfflineBanner from './components/OfflineBanner';

// The Point of Sale area, the original app, functionally unchanged, now
// living inside the three-tab shell. Sidebar and mobile header are POS-only.
function PosArea() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <>
      {/* Mobile header */}
      <MobileHeader onToggleSidebar={() => setSidebarOpen(prev => !prev)} />

      {/* Sidebar backdrop (mobile) */}
      <AnimatePresence>
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-ink-950/70 z-[64] md:hidden animate-fade-in"
            onClick={closeSidebar}
          />
        )}
      </AnimatePresence>

      {/* Sidebar, fixed on all viewports so it stays pinned while the
          body scrolls. Slides off-canvas on mobile when closed. Sits below
          the desktop tab bar. */}
      <aside
        className={`
          fixed top-0 md:top-14 left-0 bottom-0 z-[65] md:z-50 w-72 bg-ink-900 md:bg-ink-900/55 border-r border-line
          transform transition-transform duration-[260ms] ease-snap
          md:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <Sidebar onCloseMobile={closeSidebar} />
      </aside>

      {/* Main content, body-level scroll so position: sticky works
          naturally inside pages. Left margin reserves room for the fixed
          sidebar on desktop; bottom padding clears the mobile tab bar. */}
      <main className="flex-1 min-w-0 pt-14 md:pt-0 pb-24 md:pb-0 md:ml-72 relative">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Welcome />} />
            <Route path="/session/:id" element={<SessionView />} />
            <Route path="/products" element={<Products />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>
    </>
  );
}

function AuthenticatedApp() {
  const location = useLocation();

  return (
    <SessionsProvider>
      <OfflineBanner />
      <div className="min-h-screen flex flex-col md:pt-14 relative overflow-x-clip">

        <TabShell />

        <div className="flex-1 flex min-w-0">
          <Routes location={location}>
            <Route path="/mini-mall" element={<MiniMall />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/*" element={<PosArea />} />
          </Routes>
        </div>
      </div>
    </SessionsProvider>
  );
}

function AppRouter() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          className="flex items-center gap-3 text-gray-500"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="w-2 h-2 rounded-full bg-gold"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
          Loading...
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <OfflineBanner />
        <Login />
      </>
    );
  }

  return <AuthenticatedApp />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </MotionConfig>
  );
}
