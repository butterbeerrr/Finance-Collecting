import { useState } from 'react';
import { Lock, LogIn, User } from 'lucide-react';
import { login } from '../api/client';

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const authData = await login(username.trim(), password);
      onLoginSuccess(authData);
    } catch (err) {
      if (!err.response) {
        setError('Unable to reach backend server at http://localhost:8080.');
      } else {
        setError(err.response?.data?.message || 'Invalid username or password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoUser, demoPass) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            FC
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">FinanceDesk</h1>
            <p className="text-xs text-slate-500">Accounts Receivable &amp; Collecting System</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Sign in to your account</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your credentials to access receivables, collections, and tax workflows.
            </p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="loginUsername"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                id="loginUsername"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="loginPassword"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                id="loginPassword"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Demo Credentials (Grading)
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => fillDemo('admin', 'demo123')}
              className="text-left p-2.5 rounded-lg bg-white border border-slate-200 hover:border-sky-400 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">admin</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 font-semibold">
                  Admin
                </span>
              </div>
              <div className="text-slate-500 mt-0.5">Password: demo123</div>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('demo', 'demo123')}
              className="text-left p-2.5 rounded-lg bg-white border border-slate-200 hover:border-sky-400 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">demo</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                  Collector
                </span>
              </div>
              <div className="text-slate-500 mt-0.5">Password: demo123</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
