import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-extrabold text-[#171717] dark:text-white mb-2">Contact &amp; Coordination Desk</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-8">
        Questions about hospital onboarding, donation camps, or platform support? Reach out below.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-5 space-y-3 text-sm">
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#C62828]" /> +91-80-4000-1000 (Demo Desk)</p>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#C62828]" /> support@bloodconnect.demo</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#C62828]" /> Bengaluru, Karnataka, India</p>
          </div>
        </div>

        <div className="md:col-span-3 rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card">
          {sent ? (
            <div className="text-center py-8 space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <p className="font-bold">Message received</p>
              <p className="text-xs text-slate-500">Our coordination desk will respond shortly.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="space-y-4"
            >
              <input required placeholder="Your Name" className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm" />
              <input type="email" required placeholder="Email Address" className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm" />
              <textarea required rows={4} placeholder="How can we help?" className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm" />
              <button type="submit" className="rounded-xl bg-[#C62828] px-5 py-2.5 text-sm font-bold text-white">
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
