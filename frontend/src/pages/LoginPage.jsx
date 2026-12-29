import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplets, LogIn, Server } from 'lucide-react';
import BloodAnimationBackground from '../animations/BloodAnimationBackground';
import { useAuth } from '../context/AuthContext';
import { getBackendBaseUrl } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Donor (O+)', email: 'donor1@bloodconnect.demo' },
  { label: 'Donor (O- Rare)', email: 'donor2@bloodconnect.demo' },
  { label: 'Requester', email: 'requester@bloodconnect.demo' },
  { label: 'Hospital (Verified)', email: 'hospital@bloodconnect.demo' },
  { label: 'Admin', email: 'admin@bloodconnect.demo' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(() => getBackendBaseUrl() || 'http://192.168.1.10:5000');

  const saveServerUrl = () => {
    localStorage.setItem('bc_server_url', serverUrl.trim());
    setShowServerConfig(false);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(`/dashboard/${user.role}`);
    } catch (err) {
      setError(err.response?.data?.message || `Network/Server error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BloodAnimationBackground className="min-h-[85vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md rounded-2xl glass-dark p-6 sm:p-8 text-white shadow-2xl">
        <div className="flex items-center gap-2.5 mb-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C62828]">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold">Sign in to BloodConnect</h1>
            <p className="text-xs text-slate-300">Access your role-based coordination dashboard</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-950/70 border border-red-500/40 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C62828] hover:bg-red-700 py-3 text-sm font-bold text-white transition-all disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {/* Demo Account Quick-Fill */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400 mb-2.5">
            Simulated Demo Accounts (Password: Demo@1234)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('Demo@1234');
                }}
                className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition-colors"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          New to BloodConnect?{' '}
          <Link to="/register" className="text-red-300 font-semibold hover:underline">
            Create an account
          </Link>
        </p>

        <div className="mt-4 pt-3 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={() => setShowServerConfig(!showServerConfig)}
            className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-white"
          >
            <Server className="h-3 w-3" /> Server: {getBackendBaseUrl() || 'Default Proxy'}
          </button>
          {showServerConfig && (
            <div className="mt-2 flex gap-2">
              <input
                type="url"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="http://192.168.1.10:5000"
                className="flex-1 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={saveServerUrl}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                Save
              </button>
            </div>
          )}
        </div>
      </div>
    </BloodAnimationBackground>
  );
}
