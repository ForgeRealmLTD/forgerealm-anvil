import { motion } from 'framer-motion';
import { useSessions } from '../contexts/SessionsContext';
import { formatCurrency } from '../utils/currency';
import PageTransition from '../components/PageTransition';
import AnimatedNumber from '../components/ui/AnimatedNumber';

export default function Welcome() {
  const { sessions, loading } = useSessions();

  const totalRevenue = sessions.reduce((sum, s) => sum + parseFloat(String(s.total_revenue || 0)), 0);
  const totalUnits = sessions.reduce((sum, s) => sum + parseInt(String(s.total_units || 0), 10), 0);
  const activeSessions = sessions.filter(s => s.status === 'active').length;

  return (
    <PageTransition>
      <div className="flex flex-col justify-center min-h-[calc(100vh-3.5rem)] px-6 md:px-14 py-10">
        <div className="w-full max-w-3xl">
          {/* Branding */}
          <div className="flex items-center gap-5 mb-10 md:mb-14">
            <img
              src="/logo.png"
              alt="ForgeRealm"
              className="w-20 h-20 md:w-28 md:h-28 rounded-sheet object-cover ring-1 ring-line-strong shadow-float shrink-0"
            />
            <div>
              <h1 className="font-display text-4xl md:text-6xl font-extrabold text-white leading-[0.95]">
                ForgeRealm
              </h1>
              <p className="text-gray-400 text-lg md:text-xl mt-2">Point of Sale</p>
            </div>
          </div>

          {/* Stats: one headline figure, two supporting counts */}
          {!loading && sessions.length > 0 && (
            <div className="flex flex-wrap items-end gap-x-12 gap-y-6 mb-10 md:mb-14">
              <div>
                <p className="text-sm font-medium text-gray-400 mb-1">Revenue</p>
                <AnimatedNumber
                  value={totalRevenue}
                  format={formatCurrency}
                  className="num block text-5xl md:text-7xl font-extrabold text-gold leading-none"
                />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-400 mb-1">Units Sold</p>
                <p className="num text-3xl md:text-4xl font-bold text-white leading-none">{String(totalUnits)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-400 mb-1">Active</p>
                <p className="num text-3xl md:text-4xl font-bold text-green-400 leading-none flex items-center gap-2.5">
                  {String(activeSessions)}
                  {activeSessions > 0 && <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />}
                </p>
              </div>
            </div>
          )}

          {/* Prompt */}
          <div className="text-gray-400 max-w-md">
            {loading ? (
              <div className="flex items-center gap-3">
                <motion.div
                  className="w-2 h-2 rounded-full bg-gold"
                  animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                />
                <p>Loading...</p>
              </div>
            ) : sessions.length === 0 ? (
              <>
                <p className="text-lg text-gray-200 mb-2">Welcome to ForgeRealm Anvil</p>
                <p className="text-base leading-relaxed">
                  Create your stall session from the sidebar to start tracking sales.
                </p>
              </>
            ) : (
              <p className="text-base">Select a session from the sidebar, or create a new one.</p>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
