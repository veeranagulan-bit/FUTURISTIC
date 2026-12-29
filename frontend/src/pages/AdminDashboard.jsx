import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  FileText,
  Flame,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import SettingsPanel from '../components/SettingsPanel';
import api from '../services/api';

const NAV_ITEMS = [
  { id: 'analytics', label: 'Analytics Dashboard', icon: LayoutDashboard },
  { id: 'hospitals', label: 'Hospital Verification', icon: Building2 },
  { id: 'heatmap', label: 'Demand Heatmap & Forecast', icon: Flame },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [heatmap, setHeatmap] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [toast, setToast] = useState('');

  const loadAll = async () => {
    const [aRes, hRes, hmRes, uRes, lRes] = await Promise.allSettled([
      api.get('/admin/analytics'),
      api.get('/hospitals'),
      api.get('/admin/heatmap'),
      api.get('/admin/users'),
      api.get('/admin/audit-logs'),
    ]);
    if (aRes.status === 'fulfilled') setAnalytics(aRes.value.data);
    if (hRes.status === 'fulfilled') setHospitals(hRes.value.data.hospitals || []);
    if (hmRes.status === 'fulfilled') setHeatmap(hmRes.value.data);
    if (uRes.status === 'fulfilled') setUsers(uRes.value.data.users || []);
    if (lRes.status === 'fulfilled') setLogs(lRes.value.data.logs || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const verifyHospital = async (id, verificationStatus) => {
    await api.patch(`/admin/hospitals/${id}/verify`, { verificationStatus });
    setToast(`Hospital verification status updated to ${verificationStatus}.`);
    loadAll();
  };

  const ov = analytics?.overview || {};

  return (
    <DashboardLayout
      title="Administrator Command Center"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {toast && (
        <div className="mb-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="underline">Dismiss</button>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Users', value: ov.totalUsers ?? 0 },
              { label: 'Available Donors', value: `${ov.availableDonors ?? 0} / ${ov.totalDonors ?? 0}` },
              { label: 'Pending Hospitals', value: ov.pendingHospitals ?? 0 },
              { label: 'Fulfilment Rate', value: `${ov.fulfilmentRate ?? 0}%` },
            ].map((card) => (
              <div key={card.label} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card">
                <p className="text-xs text-slate-500">{card.label}</p>
                <p className="text-2xl sm:text-3xl font-black mt-1">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card">
              <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#C62828]" /> Blood Group Demand vs Available Stock
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.bloodGroupDemand || []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="bloodGroup" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="requests" fill="#C62828" name="Requests" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="availableUnits" fill="#16A34A" name="Bank Units" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card">
              <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#C62828]" /> Monthly Request &amp; Donor Trends
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="requests" stroke="#C62828" fill="#C62828" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="fulfilled" stroke="#16A34A" fill="#16A34A" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'hospitals' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Hospital &amp; Blood Bank Verification</h2>
          {hospitals.map((h) => (
            <div key={h._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-sm">{h.name}</h3>
                <p className="text-xs text-slate-500">{h.address} • License: {h.licenseNumber || 'N/A'}</p>
                <span className="inline-block mt-1 text-xs font-bold uppercase text-amber-600">{h.verificationStatus}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => verifyHospital(h._id, 'verified')}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Verify
                </button>
                <button
                  type="button"
                  onClick={() => verifyHospital(h._id, 'rejected')}
                  className="rounded-xl border border-red-300 text-red-600 px-3.5 py-2 text-xs font-bold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'heatmap' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-extrabold">Geographical Demand Heatmap &amp; Forecasting</h2>
            <p className="text-xs text-amber-600 font-semibold mt-1">{heatmap?.disclaimer}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {heatmap?.hotspots?.map((spot) => (
              <div key={spot.area} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5">
                <h3 className="font-bold text-sm">{spot.area}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Historical Requests: <strong>{spot.totalRequests}</strong> • Critical: <strong>{spot.criticalCount}</strong>
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6">
            <h3 className="font-bold text-sm mb-3">Estimated Next 30-Day Demand (Statistical Estimate)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {heatmap?.forecast?.map((f) => (
                <div key={f.bloodGroup} className="rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-center">
                  <p className="font-black text-[#C62828]">{f.bloodGroup}</p>
                  <p className="text-lg font-extrabold mt-1">~{f.estimatedNext30Days}</p>
                  <p className="text-[10px] text-slate-400">est. units</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Registered Users ({users.length})</h2>
          {users.map((u) => (
            <div key={u._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-sm">{u.name} <span className="uppercase text-[10px] text-[#C62828] ml-1">{u.role}</span></p>
                <p className="text-slate-500">{u.email} • {u.locationName}</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full font-bold ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                {u.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Security &amp; Verification Audit Logs</h2>
          {logs.map((l) => (
            <div key={l._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 text-xs flex items-center justify-between">
              <div>
                <p className="font-bold text-[#C62828]">{l.action}</p>
                <p className="text-slate-500 mt-0.5">
                  Actor: {l.actorId?.name || 'System'} ({l.actorRole}) • Target: {l.targetModel}
                </p>
              </div>
              <span className="text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && <SettingsPanel />}
    </DashboardLayout>
  );
}
