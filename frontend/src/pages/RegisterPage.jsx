import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, Server } from 'lucide-react';
import BloodAnimationBackground from '../animations/BloodAnimationBackground';
import { useAuth } from '../context/AuthContext';
import { getBackendBaseUrl } from '../services/api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: searchParams.get('role') || 'donor',
    bloodGroup: 'O+',
    locationName: 'Coimbatore',
    coordinates: [76.9558, 11.0168],
    hospitalName: '',
    licenseNumber: '',
    termsAccepted: false,
  });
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
      const user = await register(form);
      navigate(`/dashboard/${user.role}`);
    } catch (err) {
      setError(err.response?.data?.message || `Network/Server error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BloodAnimationBackground className="min-h-[85vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg rounded-2xl glass-dark p-6 sm:p-8 text-white shadow-2xl">
        <div className="flex items-center gap-2.5 mb-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C62828]">
            <UserPlus className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold">Join BloodConnect</h1>
            <p className="text-xs text-slate-300">Every Drop Matters. Every Second Counts.</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-950/70 border border-red-500/40 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Phone *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Role *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl bg-[#1a1f2e] border border-white/15 px-3 py-2 text-sm text-white"
              >
                <option value="donor">Voluntary Donor</option>
                <option value="requester">Patient / Requester</option>
                <option value="hospital">Hospital / Blood Bank</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Blood Group</label>
              <select
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="w-full rounded-xl bg-[#1a1f2e] border border-white/15 px-3 py-2 text-sm text-white"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Location / City</label>
              <input
                type="text"
                value={form.locationName}
                onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          {form.role === 'hospital' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Hospital / Bank Name *</label>
                <input
                  type="text"
                  required
                  value={form.hospitalName}
                  onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
                  className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Blood Bank License No.</label>
                <input
                  type="text"
                  value={form.licenseNumber}
                  onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                  className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              required
              checked={form.termsAccepted}
              onChange={(e) => setForm({ ...form, termsAccepted: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#C62828]"
            />
            <span>
              I accept the Terms &amp; Privacy Policy and understand that BloodConnect coordinates
              requests while qualified hospital staff perform final medical screening.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#C62828] hover:bg-red-700 py-3 text-sm font-bold text-white transition-all disabled:opacity-60"
          >
            {loading ? 'Creating Account…' : 'Create BloodConnect Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="text-red-300 font-semibold hover:underline">
            Sign in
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
