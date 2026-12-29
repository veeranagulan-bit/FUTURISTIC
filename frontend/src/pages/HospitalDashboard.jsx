import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Droplets,
  LayoutDashboard,
  MapPin,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import SettingsPanel from '../components/SettingsPanel';
import LiveMap from '../components/LiveMap';
import api from '../services/api';
import { getSocket } from '../services/socket';

const NAV_ITEMS = [
  { id: 'overview', label: 'Verify Requests', icon: LayoutDashboard },
  { id: 'inventory', label: 'Blood Inventory', icon: Droplets },
  { id: 'coordination', label: 'Donor Coordination', icon: Users },
  { id: 'map', label: 'Nearby Donors Map', icon: MapPin },
  { id: 'settings', label: 'Hospital Profile & Settings', icon: Settings },
];

export default function HospitalDashboard() {
  const [tab, setTab] = useState('overview');
  const [hospital, setHospital] = useState(null);
  const [requests, setRequests] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [donors, setDonors] = useState([]);
  const [selectedReqDetail, setSelectedReqDetail] = useState(null);
  const [toast, setToast] = useState('');

  const loadAll = async () => {
    const [hRes, rRes, dRes] = await Promise.allSettled([
      api.get('/hospitals/my'),
      api.get('/requests'),
      api.get('/donors/nearby?radius=20'),
    ]);
    if (hRes.status === 'fulfilled') {
      const hosp = hRes.value.data.hospital;
      setHospital(hosp);
      const invRes = await api.get(`/inventory?hospitalId=${hosp._id}`);
      setInventory(invRes.data.inventory || []);
    }
    if (rRes.status === 'fulfilled') setRequests(rRes.value.data.requests || []);
    if (dRes.status === 'fulfilled') setDonors(dRes.value.data.donors || []);
  };

  useEffect(() => {
    loadAll();
    const socket = getSocket();
    if (!socket) return;
    const refresh = () => loadAll();
    socket.on('request:created', refresh);
    socket.on('donor:response', refresh);
    return () => {
      socket.off('request:created', refresh);
      socket.off('donor:response', refresh);
    };
  }, []);

  const handleVerify = async (id, action) => {
    try {
      const res = await api.patch(`/requests/${id}/verify`, { action });
      setToast(
        action === 'approve'
          ? `Request verified! Matched & notified ${res.data.matchedCount} consenting donor(s) within ${res.data.radiusKm} km.`
          : 'Request rejected.'
      );
      loadAll();
    } catch (err) {
      setToast(err.response?.data?.message || 'Verification failed');
    }
  };

  const handleUpdateStock = async (bloodGroup, newUnits) => {
    if (!hospital) return;
    try {
      await api.patch('/inventory', {
        hospitalId: hospital._id,
        bloodGroup,
        units: Number(newUnits),
        reason: 'Updated from Hospital Dashboard',
      });
      setToast(`Updated ${bloodGroup} stock to ${newUnits} units.`);
      loadAll();
    } catch (err) {
      setToast(err.response?.data?.message || 'Inventory update failed');
    }
  };

  const openCoordination = async (reqId) => {
    const res = await api.get(`/requests/${reqId}`);
    setSelectedReqDetail(res.data);
    setTab('coordination');
  };

  const handleMarkFulfilled = async (reqId, donorId = null) => {
    await api.patch(`/requests/${reqId}/status`, {
      status: 'Fulfilled',
      note: 'Fulfilled and confirmed by hospital blood bank',
      fulfilledByDonorId: donorId,
    });
    setToast('Request marked Fulfilled and Blood Hero certificate issued.');
    loadAll();
    if (selectedReqDetail) openCoordination(reqId);
  };

  return (
    <DashboardLayout
      title={hospital ? hospital.name : 'Hospital / Blood Bank Dashboard'}
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {hospital && hospital.verificationStatus !== 'verified' && (
        <div className="mb-5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
          <span>
            <strong>Verification Status: {hospital.verificationStatus.toUpperCase()}.</strong>{' '}
            Emergency request approval &amp; inventory updates are locked until an Administrator
            verifies your hospital license.
          </span>
        </div>
      )}

      {toast && (
        <div className="mb-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="underline">Dismiss</button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Emergency Requests Queue</h2>
          {requests.map((r) => (
            <div
              key={r._id}
              className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C62828] text-white font-black">
                  {r.bloodGroup}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm">{r.requestCode} — {r.patientName}</span>
                    <span className="rounded-full bg-red-100 text-[#C62828] px-2 py-0.5 text-[10px] font-bold uppercase">
                      {r.urgency}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {r.units} unit(s) {r.bloodComponent} • Status: <strong>{r.status}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {r.status === 'Awaiting Hospital Verification' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleVerify(r._id, 'approve')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Approve &amp; Match Donors
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerify(r._id, 'reject')}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-300 text-red-600 px-3.5 py-2 text-xs font-bold"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => openCoordination(r._id)}
                  className="rounded-xl border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold"
                >
                  Coordinate Responses
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Blood Inventory Management</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {inventory.map((item) => (
              <div
                key={item._id}
                className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl font-black text-[#C62828]">{item.bloodGroup}</span>
                  <span className="text-xs text-slate-400">
                    Updated {new Date(item.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-3xl font-black">{item.units} <span className="text-xs font-normal text-slate-500">units</span></p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateStock(item.bloodGroup, Math.max(0, item.units - 1))}
                    className="flex-1 rounded-lg border border-slate-200 dark:border-white/15 py-1.5 text-sm font-bold"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStock(item.bloodGroup, item.units + 1)}
                    className="flex-1 rounded-lg bg-[#171717] dark:bg-white text-white dark:text-[#171717] py-1.5 text-sm font-bold"
                  >
                    +1
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'coordination' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Donor Response Coordination</h2>
          {selectedReqDetail?.request ? (
            <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-bold text-base">
                    {selectedReqDetail.request.requestCode} ({selectedReqDetail.request.bloodGroup})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Accepted: {selectedReqDetail.summary?.acceptedCount} • Earliest ETA:{' '}
                    {selectedReqDetail.summary?.earliestEta ? `${selectedReqDetail.summary.earliestEta} mins` : '—'}
                  </p>
                </div>
                {selectedReqDetail.request.status !== 'Fulfilled' && (
                  <button
                    type="button"
                    onClick={() => handleMarkFulfilled(selectedReqDetail.request._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Mark Request Fulfilled
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {selectedReqDetail.responses?.map((resp) => (
                  <div key={resp._id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold">
                        {resp.donorId?.userId?.name || resp.donorId?.donorCode} ({resp.donorId?.bloodGroup})
                      </p>
                      <p className="text-slate-500">
                        {resp.donorId?.approximateArea} • ETA: {resp.etaMinutes ? `${resp.etaMinutes} min` : 'N/A'}
                      </p>
                    </div>
                    {resp.response === 'accepted' && selectedReqDetail.request.status !== 'Fulfilled' && (
                      <button
                        type="button"
                        onClick={() => handleMarkFulfilled(selectedReqDetail.request._id, resp.donorId?._id)}
                        className="rounded-lg bg-[#C62828] px-3 py-1.5 text-white font-bold"
                      >
                        Confirm Donation &amp; Fulfil
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a request from Verify Requests to coordinate responses.</p>
          )}
        </div>
      )}

      {tab === 'map' && <LiveMap donors={donors} hospitals={hospital ? [hospital] : []} requests={requests} radiusKm={15} />}

      {tab === 'settings' && <SettingsPanel />}
    </DashboardLayout>
  );
}
