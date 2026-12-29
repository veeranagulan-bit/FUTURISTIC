import React from 'react';

const FAQS = [
  {
    q: 'Does BloodConnect replace hospital blood-bank screening or emergency services?',
    a: 'No. BloodConnect coordinates verified emergency requests and donor responses. Qualified blood-bank professionals always perform final donor health screening and blood compatibility cross-matching.',
  },
  {
    q: 'Why must a hospital verify an emergency request before donors are alerted?',
    a: 'Hospital verification prevents false, duplicate, or unverified emergency broadcasts and ensures donors are only mobilized for genuine clinical needs.',
  },
  {
    q: 'How is my location privacy protected as a donor?',
    a: 'Location sharing requires explicit consent. Public maps only show approximate zones, and exact coordinates or phone numbers are never exposed publicly.',
  },
  {
    q: 'What happens when I click Accept on a blood request?',
    a: 'You are prompted to enter your estimated arrival time (ETA in minutes) and confirm location-sharing consent. The requester and hospital immediately see the total accepted count and fastest arrival times.',
  },
  {
    q: 'Will I keep getting alerts if I decline a request?',
    a: 'No. Declined requests are recorded so you will never receive repeated alerts for that same request.',
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#C62828]">Donation &amp; Safety Guide</p>
        <h1 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">Frequently Asked Questions</h1>
      </div>

      <div className="space-y-3">
        {FAQS.map((item) => (
          <details
            key={item.q}
            className="group rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 shadow-card"
          >
            <summary className="cursor-pointer font-bold text-sm sm:text-base text-[#171717] dark:text-white list-none flex items-center justify-between">
              <span>{item.q}</span>
              <span className="text-[#C62828] font-bold ml-4">+</span>
            </summary>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
