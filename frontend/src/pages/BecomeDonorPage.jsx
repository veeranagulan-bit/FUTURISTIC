import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Bell, QrCode, ShieldCheck } from 'lucide-react';

export default function BecomeDonorPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 space-y-10">
      <div className="rounded-[24px] bg-gradient-to-br from-[#C62828] to-[#7F1D1D] p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-4 max-w-xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold">Become a Verified Voluntary Donor</h1>
          <p className="text-red-100 text-sm sm:text-base leading-relaxed">
            Toggle your availability anytime, control your location-sharing privacy, respond to
            verified emergencies with your ETA, and earn non-monetary Blood Hero certificates.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/register?role=donor"
              className="rounded-xl bg-white text-[#C62828] px-6 py-3 text-sm font-extrabold hover:bg-red-50"
            >
              Register as Donor
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Sign In to Donor Dashboard
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5 w-full max-w-xs space-y-3 text-xs">
          <p className="font-bold uppercase tracking-wider text-red-200">Digital Donor Card Preview</p>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-extrabold">Aarav Patel</p>
              <p className="text-red-200">ID: BC-DNR-1001</p>
            </div>
            <span className="h-11 w-11 rounded-xl bg-white text-[#C62828] font-black text-lg flex items-center justify-center">
              O+
            </span>
          </div>
          <div className="pt-2 border-t border-white/15 flex items-center justify-between">
            <span className="text-emerald-300 font-semibold">● Available</span>
            <QrCode className="h-6 w-6 text-white/80" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { icon: Bell, title: 'Zero Spam Guarantee', desc: 'Decline any request once and you will never receive repeated alerts for that request.' },
          { icon: Award, title: 'Blood Hero Rewards', desc: 'Earn First Step Hero, Life Saver, Community Hero & Champion certificates on verified donations.' },
          { icon: ShieldCheck, title: 'Professional Screening', desc: 'BloodConnect never declares medical eligibility—qualified blood-bank professionals perform final screening.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card">
              <Icon className="h-6 w-6 text-[#C62828] mb-3" />
              <h2 className="font-bold text-[#171717] dark:text-white">{item.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
