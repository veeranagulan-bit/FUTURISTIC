import React from 'react';
import { Link } from 'react-router-dom';
import { Droplets, ShieldAlert } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#171717] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3 md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C62828] text-white">
                <Droplets className="h-5 w-5" />
              </span>
              <span className="text-xl font-extrabold text-white">
                Blood<span className="text-red-400">Connect</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Every Drop Matters. Every Second Counts. Smart blood donation, emergency blood request
              verification, geospatial donor matching, and hospital coordination platform.
            </p>
            <div className="flex items-start gap-2 rounded-xl bg-white/5 border border-white/10 p-3 text-xs text-slate-400 max-w-lg">
              <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Medical &amp; Demo Safeguard:</strong> BloodConnect coordinates verified
                requests and does not replace emergency medical services or hospital blood-bank
                operations. Final donor screening and compatibility testing are always performed by
                qualified professionals. Seeded accounts and locations are clearly labeled simulated
                demo data.
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/find-blood" className="hover:text-white transition-colors">Find Blood &amp; Rare Finder</Link></li>
              <li><Link to="/nearby-blood-banks" className="hover:text-white transition-colors">Nearby Blood Banks</Link></li>
              <li><Link to="/donation-camps" className="hover:text-white transition-colors">Donation Camps</Link></li>
              <li><Link to="/become-donor" className="hover:text-white transition-colors">Become a Donor</Link></li>
              <li><Link to="/emergency-request" className="text-red-400 font-semibold hover:text-red-300">Emergency Request</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Resources</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white transition-colors">About BloodConnect</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
              <li><Link to="/faq" className="hover:text-white transition-colors">FAQ &amp; Eligibility Info</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact &amp; Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} BloodConnect — Smart Blood Donation &amp; Emergency Response Platform.</p>
          <p>Built for safe, hospital-verified blood coordination.</p>
        </div>
      </div>
    </footer>
  );
}
