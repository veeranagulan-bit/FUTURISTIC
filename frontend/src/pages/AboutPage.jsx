import React from 'react';
import { ShieldCheck, HeartPulse, Map, BellRing } from 'lucide-react';
import BloodAnimationBackground from '../animations/BloodAnimationBackground';

export default function AboutPage() {
  return (
    <div>
      <BloodAnimationBackground className="py-20 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-red-300">About BloodConnect</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold">Every Drop Matters. Every Second Counts.</h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
            BloodConnect bridges patients, voluntary donors, and verified hospitals through
            hospital-gated verification, 2dsphere geospatial matching, and real-time ETA
            coordination.
          </p>
        </div>
      </BloodAnimationBackground>

      <div className="mx-auto max-w-5xl px-4 py-14 grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: ShieldCheck,
            title: 'Hospital-First Verification',
            desc: 'Every emergency blood request is reviewed by authorized hospital staff before alerting donors, preventing false or duplicate broadcasts.',
          },
          {
            icon: Map,
            title: 'Privacy-Preserving Geospatial Map',
            desc: 'Uses MongoDB 2dsphere indexing to find consenting donors nearby while showing only approximate areas publicly.',
          },
          {
            icon: BellRing,
            title: 'Multi-Channel Real-Time Alerts',
            desc: 'Instant Socket.IO updates, simulated SMS dispatches, and ETA-ranked donor responses help coordinators act fast.',
          },
          {
            icon: HeartPulse,
            title: 'Clinical Safety Safeguard',
            desc: 'BloodConnect assists with coordination only. Final donor eligibility screening and cross-matching always remain with qualified blood-bank professionals.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card"
            >
              <Icon className="h-7 w-7 text-[#C62828] mb-3" />
              <h2 className="text-lg font-bold text-[#171717] dark:text-white">{card.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
