import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Droplets,
  Menu,
  Moon,
  Sun,
  X,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Find Blood', to: '/find-blood' },
  { label: 'Blood Banks', to: '/nearby-blood-banks' },
  { label: 'Camps', to: '/donation-camps' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = user ? `/dashboard/${user.role}` : '/login';

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0B0D14]/85 backdrop-blur-lg">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C62828] text-white shadow-md shadow-red-600/25">
              <Droplets className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-[#171717] dark:text-white">
                Blood<span className="text-[#C62828]">Connect</span>
              </span>
              <span className="hidden xl:block text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Every Drop Matters
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-red-50 text-[#C62828] dark:bg-red-950/50 dark:text-red-300'
                      : 'text-slate-600 hover:text-[#171717] hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/emergency-request"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#C62828] hover:bg-red-700 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm shadow-red-600/30 transition-all"
            >
              <AlertCircle className="h-4 w-4" />
              Emergency Request
            </Link>

            {user ? (
              <>
                <NotificationBell />
                <Link
                  to={dashboardPath}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#C62828]" />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="hidden md:inline-flex items-center justify-center p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:bg-red-950/40"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-2 rounded-xl bg-[#171717] dark:bg-white text-white dark:text-[#171717] text-sm font-semibold hover:opacity-90"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0D14] px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/emergency-request"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#C62828] px-4 py-2.5 text-sm font-bold text-white"
          >
            <AlertCircle className="h-4 w-4" />
            Emergency Blood Request
          </Link>
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex gap-2">
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-2.5 text-sm font-semibold"
                >
                  Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-red-200 dark:border-red-900 px-4 py-2.5 text-sm font-semibold text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-xl border border-slate-200 dark:border-white/15 py-2.5 text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-xl bg-[#171717] dark:bg-white text-white dark:text-[#171717] py-2.5 text-sm font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
