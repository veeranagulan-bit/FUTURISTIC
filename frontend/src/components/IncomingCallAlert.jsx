import React, { useEffect, useState } from 'react';
import { PhoneCall, PhoneOff, VolumeX, MapPin } from 'lucide-react';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import {
  startEmergencyRingtone,
  stopEmergencyRingtone,
  unlockAudio,
} from '../utils/ringtone';
import api from '../services/api';
import DonorAcceptModal from './DonorAcceptModal';

/**
 * Full-screen incoming-call style alert when an exact-blood-group request
 * arrives for an available donor.
 */
export default function IncomingCallAlert() {
  const { user } = useAuth();
  const [incomingReq, setIncomingReq] = useState(null);
  const [acceptModalReq, setAcceptModalReq] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Unlock Web Audio on first user interaction on phone/desktop
  useEffect(() => {
    const onInteract = () => unlockAudio();
    window.addEventListener('pointerdown', onInteract, { once: true });
    window.addEventListener('keydown', onInteract, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
    };
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'donor') return;
    const socket = getSocket();
    if (!socket) return;

    const handleMatched = (data) => {
      // Trigger incoming-call ringtone ONLY when donor is Available ON & blood group matches
      if (data.exactMatch && data.donorAvailability) {
        setIncomingReq({
          _id: data.requestId,
          requestCode: data.requestCode,
          bloodGroup: data.bloodGroup,
          bloodComponent: data.bloodComponent || 'Whole Blood',
          units: data.units,
          urgency: data.urgency,
          hospitalName: data.hospitalName,
          hospitalAddress: data.hospitalAddress,
          distanceKm: data.distanceKm,
        });
        startEmergencyRingtone();
      }
    };

    const handleUpdated = (data) => {
      if (data?.capacityFilled && incomingReq && data.requestId === incomingReq._id) {
        stopEmergencyRingtone();
        setIncomingReq(null);
      }
    };

    socket.on('donor:matched', handleMatched);
    socket.on('request:updated', handleUpdated);
    return () => {
      socket.off('donor:matched', handleMatched);
      socket.off('request:updated', handleUpdated);
      stopEmergencyRingtone();
    };
  }, [user, incomingReq]);

  const handleAnswerAccept = () => {
    stopEmergencyRingtone();
    setAcceptModalReq(incomingReq);
    setIncomingReq(null);
  };

  const handleDeclineCall = async () => {
    stopEmergencyRingtone();
    const reqId = incomingReq?._id;
    setIncomingReq(null);
    if (reqId) {
      try {
        await api.post('/responses', { requestId: reqId, response: 'declined' });
      } catch {
        // ignore
      }
    }
  };

  const handleConfirmAccept = async (payload) => {
    setSubmitting(true);
    try {
      await api.post('/responses', payload);
      setAcceptModalReq(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {incomingReq && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-gradient-to-b from-[#2b0508] via-[#11151d] to-[#0B0D14] text-white p-6 py-12">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-red-500/20 border border-red-400/40 px-4 py-1 text-xs font-bold uppercase tracking-widest text-red-200 animate-pulse">
              Incoming Emergency Blood Alert
            </span>
            <p className="text-xs text-slate-300">{incomingReq.requestCode}</p>
          </div>

          <div className="text-center space-y-4">
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-[#C62828] shadow-[0_0_60px_rgba(198,40,40,0.8)] animate-bounce">
              <span className="text-4xl font-black">{incomingReq.bloodGroup}</span>
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">{incomingReq.hospitalName}</h2>
              <p className="text-sm text-slate-300 mt-1">
                {incomingReq.units} unit(s) {incomingReq.bloodComponent} •{' '}
                <span className="uppercase font-bold text-red-300">{incomingReq.urgency}</span>
              </p>
              {incomingReq.distanceKm != null && (
                <p className="inline-flex items-center gap-1.5 mt-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200">
                  <MapPin className="h-3.5 w-3.5" /> {incomingReq.distanceKm} km from your location
                </p>
              )}
            </div>
          </div>

          <div className="w-full max-w-sm space-y-5">
            <button
              type="button"
              onClick={stopEmergencyRingtone}
              className="mx-auto flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs text-slate-300 hover:bg-white/20"
            >
              <VolumeX className="h-3.5 w-3.5" /> Silence Ringtone
            </button>

            <div className="flex items-center justify-around">
              <button
                type="button"
                onClick={handleDeclineCall}
                className="flex flex-col items-center gap-2"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 hover:bg-red-500 shadow-lg">
                  <PhoneOff className="h-7 w-7" />
                </span>
                <span className="text-xs font-semibold text-slate-300">Decline</span>
              </button>

              <button
                type="button"
                onClick={handleAnswerAccept}
                className="flex flex-col items-center gap-2"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 hover:bg-emerald-500 shadow-lg animate-pulse">
                  <PhoneCall className="h-7 w-7" />
                </span>
                <span className="text-xs font-bold text-emerald-300">Accept &amp; Share Location</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <DonorAcceptModal
        request={acceptModalReq}
        onClose={() => setAcceptModalReq(null)}
        onConfirm={handleConfirmAccept}
        submitting={submitting}
      />
    </>
  );
}
