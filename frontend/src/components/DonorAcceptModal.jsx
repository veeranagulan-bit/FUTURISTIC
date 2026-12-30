import React, { useEffect, useState } from 'react';
import { Clock, MapPin, ShieldCheck, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

async function getAccurateCoordinates() {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await Geolocation.requestPermissions();
      if (perm.location === 'granted' || perm.coarseLocation === 'granted') {
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
        });
        return [pos.coords.longitude, pos.coords.latitude];
      }
    } catch {
      // Fallback to browser geolocation below
    }
  }

  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve([pos.coords.longitude, pos.coords.latitude]),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

/**
 * Modal shown when a donor clicks ACCEPT on an emergency blood request.
 * Auto-captures live high-accuracy GPS when location sharing is enabled.
 */
export default function DonorAcceptModal({ request, onClose, onConfirm, submitting }) {
  const [etaMinutes, setEtaMinutes] = useState(20);
  const [shareLocation, setShareLocation] = useState(true);
  const [donorCoordinates, setDonorCoordinates] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [capturingGps, setCapturingGps] = useState(false);
  const [notes, setNotes] = useState('');

  const captureGps = async () => {
    setCapturingGps(true);
    setGpsStatus('Capturing live GPS…');
    const coords = await getAccurateCoordinates();
    setCapturingGps(false);
    if (coords) {
      setDonorCoordinates(coords);
      setGpsStatus(`Live GPS captured (${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}) ✓`);
      return coords;
    }
    setGpsStatus('GPS unavailable — using registered area');
    return null;
  };

  useEffect(() => {
    if (request && shareLocation) {
      captureGps();
    }
  }, [request?._id]);

  if (!request) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    let finalCoords = donorCoordinates;
    if (shareLocation && !finalCoords) {
      finalCoords = await captureGps();
    }
    onConfirm({
      requestId: request._id,
      response: 'accepted',
      etaMinutes: Number(etaMinutes),
      shareLocationForRequest: shareLocation,
      donorCoordinates: shareLocation ? finalCoords : null,
      notes,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-[#C62828] px-5 py-4 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-red-100">
              Confirm Emergency Response
            </p>
            <h3 className="text-lg font-bold">
              {request.bloodGroup} • {request.hospitalName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
              <Clock className="h-4 w-4 text-[#C62828]" />
              How soon can you reach the hospital? (ETA)
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {[15, 20, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setEtaMinutes(mins)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    Number(etaMinutes) === mins
                      ? 'bg-[#C62828] text-white border-[#C62828]'
                      : 'border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={360}
                value={etaMinutes}
                onChange={(e) => setEtaMinutes(e.target.value)}
                required
                className="w-28 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm font-semibold"
              />
              <span className="text-xs text-slate-500">minutes from now</span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-3.5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={shareLocation}
                onChange={(e) => {
                  setShareLocation(e.target.checked);
                  if (e.target.checked) captureGps();
                }}
                className="mt-1 h-4 w-4 rounded accent-[#C62828]"
              />
              <div>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  Share live GPS location for this coordination
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Allows the patient &amp; hospital to see your exact arrival location and ETA.
                </p>
                {shareLocation && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={captureGps}
                      disabled={capturingGps}
                      className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-500 disabled:opacity-60"
                    >
                      {capturingGps ? 'Locating…' : 'Refresh Live GPS'}
                    </button>
                    {gpsStatus && (
                      <span className="text-[11px] text-emerald-600 font-semibold">{gpsStatus}</span>
                    )}
                  </div>
                )}
              </div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Optional Note for Hospital Coordinator
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Leaving from Gandhipuram now"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Final medical screening and cross-matching will be performed by qualified blood-bank
              staff upon arrival.
            </span>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/15 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || capturingGps}
              className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-sm font-bold disabled:opacity-60"
            >
              {submitting ? 'Confirming…' : capturingGps ? 'Getting GPS…' : 'Confirm & Send ETA'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
