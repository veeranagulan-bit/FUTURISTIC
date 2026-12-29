import React from 'react';
import { Link } from 'react-router-dom';

const WORKFLOW = [
  { n: '1', title: 'Requester Submits Request', desc: 'Patient/requester enters blood group, component, units, urgency, required date, and verified hospital.' },
  { n: '2', title: 'Hospital Verifies Request', desc: 'Authorized hospital staff review and approve or reject the request.' },
  { n: '3', title: 'Smart Matching Engine', desc: 'Backend filters compatible, available, consenting donors starting at 5 km, expanding to 10 km and 20 km if needed.' },
  { n: '4', title: 'Real-Time Alerts (In-App + SMS)', desc: 'Matched donors receive instant alerts with Accept / Decline options.' },
  { n: '5', title: 'Donor Accepts with ETA & Location Consent', desc: 'Accepting donors provide their estimated arrival time (ETA) and choose whether to share location.' },
  { n: '6', title: 'Requester & Hospital See Fastest Arrivals', desc: 'Live panel shows accepted count, earliest ETA, and how many donors can arrive within 30 minutes.' },
  { n: '7', title: 'Clinical Screening & Donation', desc: 'Qualified blood-bank staff perform final donor screening and compatibility cross-matching.' },
  { n: '8', title: 'Fulfilment & Blood Hero Certificate', desc: 'Hospital marks the request Fulfilled and issues a verified donation certificate & badge.' },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#C62828]">End-to-End Architecture</p>
        <h1 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
          How BloodConnect Coordinates Emergencies
        </h1>
      </div>

      <div className="space-y-4">
        {WORKFLOW.map((step) => (
          <div
            key={step.n}
            className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card flex items-start gap-4"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C62828] text-white font-black text-sm">
              {step.n}
            </span>
            <div>
              <h2 className="text-base font-bold text-[#171717] dark:text-white">{step.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3 pt-2">
        <Link to="/emergency-request" className="rounded-xl bg-[#C62828] px-5 py-2.5 text-sm font-bold text-white">
          Create Emergency Request
        </Link>
        <Link to="/register?role=donor" className="rounded-xl border border-slate-300 dark:border-white/15 px-5 py-2.5 text-sm font-semibold">
          Register as Donor
        </Link>
      </div>
    </div>
  );
}
