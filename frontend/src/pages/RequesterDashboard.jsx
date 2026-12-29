import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  Clock,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Users,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import SettingsPanel from '../components/SettingsPanel';
import LiveMap from '../components/LiveMap';
import api from '../services/api';
import { getSocket } from '../services/socket';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview & My Requests', icon: LayoutDashboard },
  { id: 'tracking', label: 'Live Tracking & ETAs', icon: Activity },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TIMELINE_STEPS = [
  'Submitted',
  'Awaiting Hospital Verification',
  'Verified',
  'Donor Matching',
  'Donors Notified',
  'Responses Received',
  'Hospital Coordination',
  'Fulfilled',
];

export default function RequesterDashboard() {
  const [tab, setTab] = useState('overview');
  const [requests, setRequests] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [notifications, setNotifications] = useState([]);

  const loadData = async () => {
    const [rRes, nRes] = await Promise.allSettled([api.get('/requests'), api.get('/notifications')]);
    if (rRes.status === 'fulfilled') {
      const list = rRes.value.data.requests || [];
      setRequests(list);
      if (list.length && !selectedDetail) {
        loadDetail(list[0]._id);
      } else if (selectedDetail?.request?._id) {
        loadDetail(selectedDetail.request._id);
      }
    }
    if (nRes.status === 'fulfilled') setNotifications(nRes.value.data.notifications || []);
  };

  const loadDetail = async (id) => {
    const res = await api.get(`/requests/${id}`);
    setSelectedDetail(res.data);
  };

  useEffect(() => {
    loadData();
    const socket = getSocket();
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('request:verified', refresh);
    socket.on('request:updated', refresh);
    socket.on('donor:response', refresh);
    return () => {
      socket.off('request:verified', refresh);
      socket.off('request:updated', refresh);
      socket.off('donor:response', refresh);
    };
  }, []);

  return (
    <DashboardLayout
      title="Patient / Requester Dashboard"
      navItems={NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {(tab === 'overview' || tab === 'tracking') && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold">Your Emergency Blood Requests</h2>
              <p className="text-xs text-slate-500">
                Real-time verification status, accepted donor count, and fastest arrival ETAs.
              </p>
            </div>
            <Link
              to="/emergency-request"
              className="inline-flex items-center gap-2 rounded-xl bg-[#C62828] hover:bg-red-700 px-4 py-2.5 text-xs font-bold text-white"
            >
              <PlusCircle className="h-4 w-4" /> Create Blood Request
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Requests List */}
            <div className="lg:col-span-5 space-y-3">
              {requests.length === 0 ? (
                <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 text-sm text-slate-500">
                  No requests created yet.
                </div>
              ) : (
                requests.map((r) => (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => loadDetail(r._id)}
                    className={`w-full text-left rounded-card border p-4 transition-all ${
                      selectedDetail?.request?._id === r._id
                        ? 'bg-red-50/70 dark:bg-red-950/30 border-[#C62828]'
                        : 'bg-white dark:bg-[#141824] border-slate-200 dark:border-white/10 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{r.requestCode}</span>
                      <span className="rounded-full bg-[#C62828] text-white px-2.5 py-0.5 text-xs font-bold">
                        {r.bloodGroup}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{r.hospitalName}</p>
                    <p className="text-xs font-semibold text-emerald-600 mt-1.5">{r.status}</p>
                  </button>
                ))
              )}
            </div>

            {/* Detail, Timeline & ETA Ranking */}
            <div className="lg:col-span-7">
              {selectedDetail?.request ? (
                <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-extrabold">{selectedDetail.request.requestCode}</h3>
                      <p className="text-xs text-slate-500">
                        {selectedDetail.request.hospitalName} • {selectedDetail.request.units} unit(s){' '}
                        {selectedDetail.request.bloodComponent}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-3 py-1 text-xs font-bold">
                      {selectedDetail.request.status}
                    </span>
                  </div>

                  {/* ETA Summary Cards (from voice recording) */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-3.5 text-center">
                      <Users className="h-4 w-4 text-[#C62828] mx-auto mb-1" />
                      <p className="text-2xl font-black">{selectedDetail.summary?.acceptedCount ?? 0}</p>
                      <p className="text-[11px] text-slate-500">Donors Accepted</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-3.5 text-center">
                      <Clock className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
                      <p className="text-2xl font-black text-emerald-600">
                        {selectedDetail.summary?.earliestEta ? `${selectedDetail.summary.earliestEta}m` : '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">Earliest Arrival ETA</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-3.5 text-center">
                      <Activity className="h-4 w-4 text-blue-600 mx-auto mb-1" />
                      <p className="text-2xl font-black">{selectedDetail.summary?.within30Count ?? 0}</p>
                      <p className="text-[11px] text-slate-500">Can Reach ≤ 30 min</p>
                    </div>
                  </div>

                  {/* Ranked Donor Responses */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Donor Responses (Sorted by Earliest ETA)
                    </h4>
                    {selectedDetail.responses?.length ? (
                      <div className="space-y-2">
                        {selectedDetail.responses.map((resp) => (
                          <div
                            key={resp._id}
                            className="rounded-xl border border-slate-200 dark:border-white/10 p-3 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-bold">
                                Donor {resp.donorId?.donorCode} ({resp.donorId?.bloodGroup})
                              </span>
                              <p className="text-slate-500 mt-0.5">
                                {resp.donorId?.approximateArea} •{' '}
                                {resp.shareLocationForRequest ? 'Location shared with hospital' : 'Private'}
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-1 font-bold ${
                                resp.response === 'accepted'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {resp.response === 'accepted' ? `ETA: ${resp.etaMinutes} min` : 'Declined'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">Waiting for donor responses…</p>
                    )}
                  </div>

                  {/* Live Donor Arrival Map */}
                  {selectedDetail.responses?.some(
                    (resp) => resp.response === 'accepted' && resp.shareLocationForRequest && resp.donorCoordinates
                  ) && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2.5">
                        Live Donor Arrival Map (Where Accepting Donors Are Coming From)
                      </h4>
                      <LiveMap
                        center={
                          selectedDetail.request.hospitalLocation?.coordinates
                            ? [
                                selectedDetail.request.hospitalLocation.coordinates[1],
                                selectedDetail.request.hospitalLocation.coordinates[0],
                              ]
                            : [11.0168, 76.9558]
                        }
                        requests={[selectedDetail.request]}
                        acceptingDonors={selectedDetail.responses.filter(
                          (resp) => resp.response === 'accepted' && resp.shareLocationForRequest
                        )}
                        destinationCoords={selectedDetail.request.hospitalLocation?.coordinates}
                        radiusKm={0}
                        height="280px"
                      />
                    </div>
                  )}

                  {/* Status Timeline */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                      Request Progress Timeline
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {TIMELINE_STEPS.map((st) => {
                        const currentIdx = TIMELINE_STEPS.indexOf(selectedDetail.request.status);
                        const stepIdx = TIMELINE_STEPS.indexOf(st);
                        const done = currentIdx >= stepIdx;
                        return (
                          <div
                            key={st}
                            className={`rounded-lg px-2.5 py-2 text-[11px] font-semibold border ${
                              done
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-200'
                                : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-400'
                            }`}
                          >
                            {st}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-8 text-center text-sm text-slate-500">
                  Select a request to view real-time tracking and donor ETAs.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Notifications</h2>
          {notifications.map((n) => (
            <div key={n._id} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4">
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-xs text-slate-500 mt-1">{n.message}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && <SettingsPanel />}
    </DashboardLayout>
  );
}
