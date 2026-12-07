import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setError('');
    setSubmitting(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 relative overflow-hidden">
      <motion.div
        className="w-full max-w-sm relative"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.9, 0.25, 1] }}
      >
        {/* Branding */}
        <div className="flex items-end gap-4 mb-8">
          <img
            src="/logo.png"
            alt="ForgeRealm"
            className="w-24 h-24 rounded-sheet object-cover ring-1 ring-line-strong shadow-float"
          />
          <div className="pb-1.5">
            <h1 className="font-display text-4xl font-extrabold text-white leading-none">ForgeRealm</h1>
            <p className="text-gray-400 text-base mt-1.5">Point of Sale</p>
          </div>
        </div>

        {/* Login form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-xl font-bold text-white">Sign In</h2>

          {error && (
            <motion.div
              role="alert"
              className="text-sm text-red-300 py-2.5 px-3.5 rounded-key bg-red-500/10 border border-red-400/25"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {error}
            </motion.div>
          )}

          <div>
            <label htmlFor="login-username" className="text-sm font-medium text-gray-300 block mb-1.5">Username</label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full h-12 text-base"
              placeholder="Enter username"
              autoFocus
              autoComplete="username"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="text-sm font-medium text-gray-300 block mb-1.5">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full h-12 text-base"
              placeholder="Enter password"
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !username.trim() || !password}
            className="btn-gold w-full h-12 text-base disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <motion.span
                  className="w-2 h-2 rounded-full bg-ink-900"
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                />
                Signing in...
              </span>
            ) : 'Sign In'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
