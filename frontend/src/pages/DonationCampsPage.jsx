import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Phone, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import LiveMap from '../components/LiveMap';

export default function DonationCampsPage() {
  const { user } = useAuth();
  const [camps, setCamps] = useState([]);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadCamps = () => {
    api.get('/camps', { params: { search } }).then((res) => setCamps(res.data.camps || []));
  };

  useEffect(() => {
    loadCamps();
  }, [search]);

  const handleRegister = async (campId) => {
    setFeedback('');
    if (!user) {
      setFeedback('Please log in to register your interest for a donation camp.');
      return;
    }
    try {
      const res = await api.post(`/camps/${campId}/register`);
      setFeedback(res.data.message);
      loadCamps();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not register for camp');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">Community Drives</p>
          <h1 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
            Blood Donation Camps
          </h1>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search camp, organizer, or area…"
          className="w-full sm:w-72 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#141824] px-4 py-2.5 text-sm"
        />
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      <LiveMap camps={camps} radiusKm={0} height="340px" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {camps.map((camp) => {
          const isRegistered =
            user && camp.registeredUsers?.some((r) => String(r.userId) === String(user._id));
          const remaining = camp.totalSlots - (camp.registeredUsers?.length || 0);

          return (
            <div
              key={camp._id}
              className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(camp.date).toLocaleDateString()} • {camp.time}
                </span>
                <h2 className="text-lg font-bold text-[#171717] dark:text-white">{camp.name}</h2>
                <p className="text-xs font-semibold text-slate-500">{camp.organizer}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#C62828] shrink-0 mt-0.5" /> {camp.address}
                </p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" /> {camp.contactPhone}
                </p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" /> {remaining} of {camp.totalSlots} slots available
                </p>
              </div>

              {isRegistered ? (
                <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Registered
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRegister(camp._id)}
                  className="w-full rounded-xl bg-[#C62828] hover:bg-red-700 py-2.5 text-xs font-bold text-white transition-colors"
                >
                  Register Interest
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
