import React, { useState } from 'react';
import { Lock, Save, User } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function SettingsPanel() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    locationName: user?.locationName || '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage('');
    const res = await api.patch('/auth/profile', { ...profile, theme });
    updateUser(res.data.user);
    setMessage('Profile & theme settings saved.');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.patch('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setMessage('Password updated successfully.');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not update password.');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {message && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card space-y-4"
      >
        <h2 className="text-base font-bold flex items-center gap-2">
          <User className="h-4 w-4 text-[#C62828]" /> Personal Details &amp; Appearance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Contact Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">City / Area</label>
            <input
              value={profile.locationName}
              onChange={(e) => setProfile({ ...profile, locationName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Theme</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
            >
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#C62828] px-4 py-2 text-xs font-bold text-white"
        >
          <Save className="h-3.5 w-3.5" /> Save Profile
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card space-y-4"
      >
        <h2 className="text-base font-bold flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#C62828]" /> Change Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (6+ chars)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#171717] dark:bg-white text-white dark:text-[#171717] px-4 py-2 text-xs font-bold"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}
