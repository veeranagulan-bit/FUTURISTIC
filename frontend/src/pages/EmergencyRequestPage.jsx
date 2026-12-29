import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = ['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'];

export default function EmergencyRequestPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdRequest, setCreatedRequest] = useState(null);

  const [form, setForm] = useState({
    patientName: '',
    contactPhone: user?.phone || '',
    bloodGroup: 'O+',
    bloodComponent: 'Whole Blood',
    units: 1,
    urgency: 'critical',
    requiredDate: new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 16),
    hospitalId: '',
    additionalInfo: '',
  });

  useEffect(() => {
    api.get('/hospitals?verifiedOnly=true').then((res) => {
      const list = res.data.hospitals || [];
      setHospitals(list);
      if (list.length) setForm((f) => ({ ...f, hospitalId: list[0]._id }));
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/requests', form);
      setCreatedRequest(res.data.request);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit blood request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="rounded-2xl bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 shadow-card overflow-hidden">
        <div className="bg-[#C62828] px-6 py-5 text-white flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold text-red-100">
              Verified Emergency Coordination
            </p>
            <h1 className="text-2xl font-extrabold mt-0.5">Emergency Blood Request</h1>
          </div>
          <AlertCircle className="h-8 w-8 text-red-200" />
        </div>

        {createdRequest ? (
          <div className="p-8 text-center space-y-4">
            <CheckCircle2 className="h-14 w-14 text-emerald-600 mx-auto" />
            <h2 className="text-2xl font-extrabold text-[#171717] dark:text-white">
              Request Submitted: {createdRequest.requestCode}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              Your request has been routed to <strong>{createdRequest.hospitalName}</strong> for
              hospital verification. Once verified, nearby compatible donors will receive instant
              alerts and SMS notifications.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                to={`/dashboard/${user?.role || 'requester'}`}
                className="rounded-xl bg-[#C62828] px-5 py-2.5 text-sm font-bold text-white"
              >
                Track Live Status in Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
            {!user && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4">
                <span>Please sign in (or use a demo Requester account) to submit and track your request.</span>
                <Link
                  to="/login"
                  className="shrink-0 rounded-lg bg-[#171717] text-white px-3 py-1.5 text-xs font-bold"
                >
                  Login
                </Link>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Patient Name *</label>
                <input
                  type="text"
                  required
                  value={form.patientName}
                  onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Contact Phone *</label>
                <input
                  type="text"
                  required
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  placeholder="+91-90000-00000"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Blood Group *</label>
                <select
                  value={form.bloodGroup}
                  onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm font-bold"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Component</label>
                <select
                  value={form.bloodComponent}
                  onChange={(e) => setForm({ ...form, bloodComponent: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                >
                  {COMPONENTS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Required Units *</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={form.units}
                  onChange={(e) => setForm({ ...form, units: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Urgency Level *</label>
                <select
                  value={form.urgency}
                  onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm font-semibold"
                >
                  <option value="critical">Critical (Immediate)</option>
                  <option value="urgent">Urgent (Within 6 hours)</option>
                  <option value="normal">Normal (Scheduled)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Required Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.requiredDate}
                  onChange={(e) => setForm({ ...form, requiredDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Verified Hospital / Blood Bank *</label>
              <select
                required
                value={form.hospitalId}
                onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
              >
                {hospitals.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} — {h.address}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Additional Information</label>
              <textarea
                rows={3}
                value={form.additionalInfo}
                onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
                placeholder="Ward / department details or doctor reference (avoid sensitive medical records)"
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                All requests require verification by authorized hospital staff before donor
                broadcasting.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#C62828] hover:bg-red-700 text-white py-3 text-sm font-bold shadow-md shadow-red-600/20 disabled:opacity-60"
            >
              {submitting ? 'Submitting Request…' : 'Submit Emergency Blood Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
