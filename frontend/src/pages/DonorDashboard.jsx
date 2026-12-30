import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  Bell,
  CheckCircle2,
  CreditCard,
  History,
  LayoutDashboard,
  MapPin,
  Settings,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import DashboardLayout from '../layouts/DashboardLayout';
import SettingsPanel from '../components/SettingsPanel';
import DonorAcceptModal from '../components/DonorAcceptModal';
import LiveMap from '../components/LiveMap';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Capacitor } from '@capacitor/core';
import { initNativePush, requestCallOverlayPermission } from '../utils/nativePush';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'requests', label: 'Nearby Emergency Requests', icon: AlertCircle },
  { id: 'map', label: 'Live Donor Map', icon: MapPin },
  { id: 'card', label: 'Digital Donor Card', icon: CreditCard },
  { id: 'rewards', label: 'Blood Hero Rewards', icon: Award },
  { id: 'history', label: 'Donation History', icon: History },
  { id: 'notifications', label: 'Notifications & SMS', icon: Bell },
  { id: 'settings', label: 'Settings & Privacy', icon: Settings },
];

export default function DonorDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [donor, setDonor] = useState(null);
  const [requests, setRequests] = useState([]);
  const [history, setHistory] = useState({ totalDonations: 0, donations: [], certificates: [], badges: [] });
  const [notifications, setNotifications] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const loadAll = async () => {
    const [pRes, rRes, hRes, nRes, hospRes] = await Promise.allSettled([
      api.get('/donors/profile'),
      api.get('/requests'),
      api.get('/donors/history'),
      api.get('/notifications'),
      api.get('/hospitals?verifiedOnly=true'),
    ]);
    if (pRes.status === 'fulfilled') setDonor(pRes.value.data.donor);
    if (rRes.status === 'fulfilled') setRequests(rRes.value.data.requests || []);
    if (hRes.status === 'fulfilled') setHistory(hRes.value.data);
    if (nRes.status === 'fulfilled') setNotifications(nRes.value.data.notifications || []);
    if (hospRes.status === 'fulfilled') setHospitals(hospRes.value.data.hospitals || []);
  };

  useEffect(() => {
    loadAll();
    const socket = getSocket();
    if (!socket) return;
    const refresh = () => loadAll();
    socket.on('donor:matched', refresh);
    socket.on('request:updated', refresh);
    socket.on('notification:new', refresh);
    return () => {
      socket.off('donor:matched', refresh);
      socket.off('request:updated', refresh);
      socket.off('notification:new', refresh);
    };
  }, []);

  const toggleAvailability = async () => {
    if (!donor) return;
    try {
      const res = await api.patch('/donors/availability', { availability: !donor.availability });
      setDonor(res.data.donor);
      initNativePush(user, res.data.donor.availability);
      setToast(`Availability updated to ${res.data.donor.availability ? 'Available' : 'Unavailable'}`);
    } catch (err) {
      setToast(err.response?.data?.message || `Could not update availability: ${err.message}`);
    }
  };

  const toggleLocationConsent = async () => {
    if (!donor) return;
    try {
      const res = await api.patch('/donors/profile', { locationConsent: !donor.locationConsent });
      setDonor(res.data.donor);
      setToast(`Location sharing ${res.data.donor.locationConsent ? 'enabled' : 'disabled'}`);
    } catch (err) {
      setToast(err.response?.data?.message || `Could not update location consent: ${err.message}`);
    }
  };

  const handleConfirmAccept = async (payload) => {
    setSubmitting(true);
    try {
      await api.post('/responses', payload);
      setSelectedRequest(null);
      setToast(`Response sent! Hospital & requester notified with your ${payload.etaMinutes}-min ETA.`);
      loadAll();
    } catch (err) {
      setToast(err.response?.data?.message || `Accept failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async (requestId) => {
    try {
      await api.post('/responses', { requestId, response: 'declined' });
      setToast('Request declined. You will not receive further alerts for this request.');
      loadAll();
    } catch (err) {
      setToast(err.response?.data?.message || `Decline failed: ${err.message}`);
    }
  };

  return (
    <DashboardLayout
      title="Donor Dashboard"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {toast && (
        <div className="mb-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="underline ml-4">Dismiss</button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card">
              <p className="text-xs text-slate-500">Blood Group</p>
              <p className="text-3xl font-black text-[#C62828] mt-1">{donor?.bloodGroup || user?.bloodGroup}</p>
            </div>
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Availability Status</p>
                <p className={`text-lg font-extrabold mt-1 ${donor?.availability ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {donor?.availability ? 'Available' : 'Unavailable'}
                </p>
              </div>
              <button type="button" onClick={toggleAvailability} aria-label="Toggle availability">
                {donor?.availability ? (
                  <ToggleRight className="h-9 w-9 text-emerald-600" />
                ) : (
                  <ToggleLeft className="h-9 w-9 text-slate-400" />
                )}
              </button>
            </div>
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card">
              <p className="text-xs text-slate-500">Active Verified Requests</p>
              <p className="text-3xl font-black mt-1">{requests.length}</p>
            </div>
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card">
              <p className="text-xs text-slate-500">Verified Donations</p>
              <p className="text-3xl font-black text-emerald-600 mt-1">{history.totalDonations}</p>
            </div>
          </div>

          {/* Privacy & Quick Controls */}
          <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-sm">Location Sharing Consent</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                When enabled, only approximate areas are shown on public maps.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleLocationConsent}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                donor?.locationConsent
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {donor?.locationConsent ? 'Location Sharing: ON' : 'Location Sharing: OFF'}
            </button>
          </div>

          {Capacitor.isNativePlatform() && (
            <div className="rounded-card bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-sm text-[#C62828] dark:text-red-300">
                  Background Phone-Call Ringtone Alerts
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Allow “Display over other apps” so incoming matching requests ring with your
                  phone’s default ringtone even while you are using other apps.
                </p>
              </div>
              <button
                type="button"
                onClick={requestCallOverlayPermission}
                className="shrink-0 rounded-xl bg-[#C62828] px-4 py-2 text-xs font-bold text-white"
              >
                Grant Overlay Permission
              </button>
            </div>
          )}
        </div>
      )}

      {(tab === 'overview' || tab === 'requests') && (
        <div className="mt-6 space-y-4">
          <h2 className="text-lg font-extrabold">Nearby Verified Emergency Requests</h2>
          {requests.length === 0 ? (
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 text-sm text-slate-500">
              No active verified requests requiring your response right now.
            </div>
          ) : (
            requests.map((req) => (
              <div
                key={req._id}
                className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C62828] text-white font-black">
                    {req.bloodGroup}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm">{req.hospitalName}</span>
                      <span className="rounded-full bg-red-100 dark:bg-red-950/60 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C62828]">
                        {req.urgency}
                      </span>
                      {req.distanceKm != null && (
                        <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                          {req.distanceKm} km from hospital
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {req.acceptedCount ?? 0} / {req.units} unit(s) accepted
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {req.requestCode} • {req.units} unit(s) {req.bloodComponent} • {req.hospitalAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {req.acceptedByOthers ? (
                    <span className="rounded-xl bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-200">
                      Accepted by someone else
                    </span>
                  ) : req.myResponse === 'accepted' ? (
                    <span className="rounded-xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      ✓ You Accepted
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDecline(req._id)}
                        className="rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(req)}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white"
                      >
                        Accept &amp; Set ETA
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'map' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Live Donor &amp; Hospital Map</h2>
          <LiveMap hospitals={hospitals} requests={requests} radiusKm={10} />
        </div>
      )}

      {tab === 'card' && donor && (
        <div className="max-w-md rounded-[24px] bg-gradient-to-br from-[#C62828] via-[#991B1B] to-[#171717] p-6 text-white shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-red-200 font-bold">
                BloodConnect Digital Donor Card
              </p>
              <h2 className="text-xl font-extrabold mt-0.5">{user?.name}</h2>
              <p className="text-xs text-red-200">{donor.donorCode}</p>
            </div>
            <span className="h-14 w-14 rounded-2xl bg-white text-[#C62828] font-black text-2xl flex items-center justify-center">
              {donor.bloodGroup}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs bg-white/10 rounded-xl p-3">
            <div>
              <p className="text-red-200">Status</p>
              <p className="font-bold">{donor.availability ? 'Available' : 'Unavailable'}</p>
            </div>
            <div>
              <p className="text-red-200">Verified Donations</p>
              <p className="font-bold">{history.totalDonations}</p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <p className="text-[11px] text-red-100 max-w-[200px]">
              Present this QR at partner blood banks for profile verification.
            </p>
            <div className="rounded-xl bg-white p-2">
              <QRCodeSVG value={`bloodconnect://donor/${donor.donorCode}`} size={72} />
            </div>
          </div>
        </div>
      )}

      {tab === 'rewards' && (
        <div className="space-y-6">
          <h2 className="text-lg font-extrabold">Blood Hero Rewards (Non-Monetary)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {history.badges.map((b) => (
              <div
                key={b.name}
                className={`rounded-card border p-5 ${
                  b.unlocked
                    ? 'bg-white dark:bg-[#141824] border-emerald-400 shadow-card'
                    : 'bg-slate-100/70 dark:bg-white/5 border-slate-200 dark:border-white/10 opacity-60'
                }`}
              >
                <Award className={`h-7 w-7 mb-2 ${b.unlocked ? 'text-[#C62828]' : 'text-slate-400'}`} />
                <h3 className="font-bold text-sm">{b.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{b.description}</p>
                <span className="inline-block mt-3 text-[11px] font-bold">
                  {b.unlocked ? '✓ Unlocked' : `Requires ${b.threshold} verified donation(s)`}
                </span>
              </div>
            ))}
          </div>

          <h3 className="text-base font-bold pt-2">Participation Certificates</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.certificates.map((c) => (
              <div key={c._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card">
                <p className="text-[11px] font-bold text-[#C62828] uppercase">{c.badgeName}</p>
                <h4 className="font-bold text-sm mt-1">{c.title}</h4>
                <p className="text-xs text-slate-500 mt-1">Issued by {c.issuedBy} • {c.certificateCode}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Verified Donation History</h2>
          {history.donations.map((d) => (
            <div key={d._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm">{d.hospitalId?.name || 'Partner Blood Bank'}</p>
                <p className="text-xs text-slate-500">{new Date(d.donationDate).toLocaleDateString()} • {d.bloodGroup} ({d.units} unit)</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-1 text-xs font-bold">
                <CheckCircle2 className="h-3.5 w-3.5" /> {d.confirmationStatus}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Notifications &amp; Simulated SMS Log</h2>
          {notifications.map((n) => (
            <div key={n._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 space-y-1.5">
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
              {n.smsPreview && (
                <p className="rounded-lg bg-slate-100 dark:bg-white/5 p-2 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                  {n.smsPreview}
                </p>
              )}
              {n.emailPreview && (
                <p className="rounded-lg bg-blue-50 dark:bg-blue-950/30 p-2 text-[11px] font-mono text-blue-800 dark:text-blue-200">
                  {n.emailPreview}
                </p>
              )}
              {n.actionTaken === 'filled_by_other' && (
                <span className="inline-block rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold">
                  Accepted by someone else
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && <SettingsPanel />}

      <DonorAcceptModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onConfirm={handleConfirmAccept}
        submitting={submitting}
      />
    </DashboardLayout>
  );
}
