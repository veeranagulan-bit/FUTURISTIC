import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Filter, MapPin, Search, ShieldAlert, Sparkles } from 'lucide-react';
import api from '../services/api';
import LiveMap from '../components/LiveMap';

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const RARE_GROUPS = ['AB-', 'O-', 'B-', 'A-'];

export default function FindBloodPage() {
  const [searchParams] = useSearchParams();
  const [bloodGroup, setBloodGroup] = useState(searchParams.get('bloodGroup') || '');
  const [radius, setRadius] = useState(15);
  const [availableOnly, setAvailableOnly] = useState(true);
  const [center, setCenter] = useState([11.0168, 76.9558]);
  const [donors, setDonors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [camps, setCamps] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async (bg = bloodGroup, rad = radius, avail = availableOnly, coords = center) => {
    setLoading(true);
    try {
      const [donorRes, hospRes, campRes, reqRes] = await Promise.all([
        api.get('/donors/nearby', {
          params: {
            lng: coords[1],
            lat: coords[0],
            radius: rad,
            bloodGroup: bg,
            availableOnly: avail,
          },
        }),
        api.get('/hospitals?verifiedOnly=true'),
        api.get('/camps'),
        api.get('/requests?scope=public'),
      ]);
      setDonors(donorRes.data.donors || []);
      setHospitals(hospRes.data.hospitals || []);
      setCamps(campRes.data.camps || []);
      setRequests(reqRes.data.requests || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [bloodGroup, radius, availableOnly]);

  const isRare = RARE_GROUPS.includes(bloodGroup);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#C62828]">
            Live Geospatial Search &amp; Rare Blood Finder
          </p>
          <h1 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
            Find Blood &amp; Nearby Consenting Donors
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Donor markers show approximate areas only. Contact is coordinated privately through
            verified hospitals.
          </p>
        </div>
        <Link
          to="/emergency-request"
          className="inline-flex items-center justify-center rounded-xl bg-[#C62828] hover:bg-red-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm"
        >
          Create Emergency Request
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Blood Group</label>
          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2.5 text-sm font-semibold"
          >
            <option value="">All Blood Groups</option>
            {BLOOD_GROUPS.filter(Boolean).map((bg) => (
              <option key={bg} value={bg}>
                {bg} {RARE_GROUPS.includes(bg) ? '(Rare)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">
            Search Radius: {radius} km
          </label>
          <input
            type="range"
            min={5}
            max={50}
            step={5}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="w-full accent-[#C62828]"
          />
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer py-2">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="h-4 w-4 accent-[#C62828]"
          />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Available donors only
          </span>
        </label>

        <button
          type="button"
          onClick={() => fetchData()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] dark:bg-white text-white dark:text-[#171717] py-2.5 px-4 text-sm font-bold"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Searching…' : `Search (${donors.length} found)`}
        </button>
      </div>

      {/* Rare Blood Group Coordination Banner */}
      {isRare && (
        <div className="rounded-card bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <strong>Rare Blood Group Mode ({bloodGroup}):</strong> Rare blood coordination routes
            verified requests to both nearby consenting {bloodGroup} donors and regional blood banks.
            Availability is never guaranteed; always coordinate through a verified hospital.
          </div>
        </div>
      )}

      {/* Live Map */}
      <LiveMap
        center={center}
        radiusKm={radius}
        donors={donors}
        hospitals={hospitals}
        camps={camps}
        requests={requests}
        onLocateUser={({ lat, lng }) => {
          const next = [lat, lng];
          setCenter(next);
          fetchData(bloodGroup, radius, availableOnly, next);
        }}
      />

      {/* Results List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {donors.map((d) => (
          <div
            key={d._id}
            className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 shadow-card flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/50 text-[#C62828] font-black text-lg">
                {d.bloodGroup}
              </div>
              <div>
                <p className="text-sm font-bold text-[#171717] dark:text-white">
                  {d.donorCode} {d.isSimulated && <span className="text-[10px] font-normal text-slate-400">(Simulated)</span>}
                </p>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3" /> {d.approximateArea} • ~{d.distanceKm} km
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                d.availability
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {d.availability ? 'Available' : 'Unavailable'}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2">
        <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
        <span>
          Blood-group matching is not final clinical compatibility testing. Qualified blood-bank
          professionals perform final donor screening and cross-matching.
        </span>
      </div>
    </div>
  );
}
