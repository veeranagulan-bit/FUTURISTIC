import React, { useEffect, useState } from 'react';
import { Building2, Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import LiveMap from '../components/LiveMap';

export default function NearbyBloodBanksPage() {
  const [hospitals, setHospitals] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([api.get('/hospitals'), api.get('/inventory')]).then(([hRes, iRes]) => {
      setHospitals(hRes.data.hospitals || []);
      setInventory(iRes.data.inventory || []);
    });
  }, []);

  const filtered = hospitals.filter(
    (h) =>
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.city.toLowerCase().includes(search.toLowerCase()) ||
      h.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Verified Hospitals &amp; Blood Centres
          </p>
          <h1 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
            Nearby Blood Banks
          </h1>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search hospital or city…"
          className="w-full sm:w-72 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#141824] px-4 py-2.5 text-sm"
        />
      </div>

      <LiveMap hospitals={filtered} radiusKm={0} height="360px" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((h) => {
          const stock = inventory.filter((i) => String(i.hospitalId?._id) === String(h._id));
          return (
            <div
              key={h._id}
              className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#171717] dark:text-white">{h.name}</h2>
                    <p className="text-xs text-slate-500 capitalize">{h.type.replace('_', ' ')}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    h.verificationStatus === 'verified'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {h.verificationStatus.toUpperCase()}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#C62828]" /> {h.address}</p>
                <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-blue-600" /> {h.phone}</p>
                <p className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-emerald-600" /> {h.operatingHours}</p>
              </div>

              {stock.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-2 border-t border-slate-100 dark:border-white/10">
                  {stock.map((s) => (
                    <div key={s._id} className="rounded-lg bg-slate-50 dark:bg-white/5 p-1.5 text-center">
                      <p className="text-[10px] font-bold text-[#C62828]">{s.bloodGroup}</p>
                      <p className="text-xs font-extrabold">{s.units}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
