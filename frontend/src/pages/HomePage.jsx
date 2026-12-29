import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Droplets,
  Heart,
  MapPin,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import AnimatedHero from '../animations/AnimatedHero';
import api from '../services/api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Submit Emergency Request',
    desc: 'Requester enters blood group, units, urgency, and selects a verified hospital.',
    icon: AlertCircle,
  },
  {
    step: '02',
    title: 'Hospital Verification',
    desc: 'Authorized hospital staff verify the request to prevent false or duplicate alerts.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Smart Geospatial Matching',
    desc: '2dsphere matching filters compatible, available, consenting donors (5 → 10 → 20 km).',
    icon: Radio,
  },
  {
    step: '04',
    title: 'Real-Time ETA & Coordination',
    desc: 'Donors accept with ETA & location consent; hospitals coordinate final screening.',
    icon: CheckCircle2,
  },
];

const STORIES = [
  {
    quote:
      'Hospital verification gave our family confidence, and two O+ donors confirmed within 18 minutes with live arrival ETAs.',
    author: 'Simulated Case Study — Trauma Standby',
    tag: 'O+ Packed RBC',
  },
  {
    quote:
      'Finding AB- platelets used to take hours of phone calls. BloodConnect surfaced verified bank stock and nearby consenting donors in seconds.',
    author: 'Simulated Case Study — Oncology Unit',
    tag: 'AB- Rare Group',
  },
  {
    quote:
      'I love toggling my availability and earning verified Blood Hero certificates after each hospital-confirmed donation.',
    author: 'Simulated Donor Story — Bengaluru',
    tag: 'Life Saver Badge',
  },
];

export default function HomePage() {
  const [inventorySummary, setInventorySummary] = useState({});
  const [publicRequests, setPublicRequests] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [camps, setCamps] = useState([]);

  useEffect(() => {
    Promise.allSettled([
      api.get('/inventory'),
      api.get('/requests?scope=public'),
      api.get('/hospitals?verifiedOnly=true'),
      api.get('/camps'),
    ]).then(([invRes, reqRes, hospRes, campRes]) => {
      if (invRes.status === 'fulfilled') setInventorySummary(invRes.value.data.summary || {});
      if (reqRes.status === 'fulfilled') setPublicRequests(reqRes.value.data.requests || []);
      if (hospRes.status === 'fulfilled') setHospitals(hospRes.value.data.hospitals || []);
      if (campRes.status === 'fulfilled') setCamps(campRes.value.data.camps || []);
    });
  }, []);

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#0B0D14]">
      {/* 1. Cinematic 3D Bloodstream Hero */}
      <AnimatedHero />

      {/* 2. How BloodConnect Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#C62828]">
              Verified Emergency Workflow
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#171717] dark:text-white mt-1">
              How BloodConnect Works
            </h2>
          </div>
          <Link
            to="/how-it-works"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C62828] hover:underline"
          >
            Explore full workflow <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                className="rounded-card bg-white dark:bg-[#141824] border border-slate-200/80 dark:border-white/10 p-6 shadow-card"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50 text-[#C62828]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-black text-slate-200 dark:text-white/10">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#171717] dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 3. Blood Group Availability */}
      <section className="bg-white dark:bg-[#10141F] border-y border-slate-200/70 dark:border-white/10 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#C62828]">
                Live Verified Stock Summary
              </p>
              <h2 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
                Blood Group Availability
              </h2>
            </div>
            <Link
              to="/find-blood"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#171717] dark:bg-white text-white dark:text-[#171717] px-4 py-2 text-xs font-bold"
            >
              Open Live Donor Map &amp; Rare Finder
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
            {BLOOD_GROUPS.map((bg) => {
              const units = inventorySummary[bg] ?? 0;
              const low = units < 10;
              return (
                <Link
                  key={bg}
                  to={`/find-blood?bloodGroup=${encodeURIComponent(bg)}`}
                  className="group rounded-card border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#171C2B] p-4 text-center hover:border-[#C62828] transition-all"
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/60 text-[#C62828] font-black text-base group-hover:scale-105 transition-transform">
                    {bg}
                  </div>
                  <p className="mt-3 text-xl font-extrabold text-[#171717] dark:text-white">
                    {units} <span className="text-xs font-normal text-slate-500">units</span>
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      low
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {low ? 'Low Stock' : 'Available'}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Active Emergency Requests & Nearby Blood Banks */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Emergency Requests */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#C62828]">
                  Hospital-Verified Feed
                </p>
                <h2 className="text-2xl font-extrabold text-[#171717] dark:text-white">
                  Active Emergency Requests
                </h2>
              </div>
              <Link
                to="/emergency-request"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C62828] px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                Request Blood
              </Link>
            </div>

            <div className="space-y-3">
              {publicRequests.length === 0 ? (
                <div className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 text-sm text-slate-500">
                  No active verified emergency requests right now.
                </div>
              ) : (
                publicRequests.slice(0, 4).map((req) => (
                  <div
                    key={req._id}
                    className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C62828] text-white font-black text-lg">
                        {req.bloodGroup}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#171717] dark:text-white">
                            {req.hospitalName}
                          </span>
                          <span className="rounded-full bg-red-100 dark:bg-red-950/60 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C62828]">
                            {req.urgency}
                          </span>
                          {req.isSimulated && (
                            <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                              Simulated Demo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {req.requestCode} • {req.units} unit(s) {req.bloodComponent} • Status:{' '}
                          <strong className="text-emerald-600">{req.status}</strong>
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/login"
                      className="shrink-0 rounded-xl border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 text-center"
                    >
                      Respond as Donor
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Nearby Blood Banks */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                  Verified Facilities
                </p>
                <h2 className="text-2xl font-extrabold text-[#171717] dark:text-white">
                  Nearby Blood Banks
                </h2>
              </div>
              <Link
                to="/nearby-blood-banks"
                className="text-xs font-semibold text-[#C62828] hover:underline"
              >
                View all
              </Link>
            </div>

            <div className="space-y-3">
              {hospitals.slice(0, 3).map((h) => (
                <div
                  key={h._id}
                  className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Building2 className="h-5 w-5 text-blue-600 shrink-0" />
                      <h3 className="text-sm font-bold text-[#171717] dark:text-white">{h.name}</h3>
                    </div>
                    <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      Verified
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {h.address}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">{h.operatingHours}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured Donation Camps */}
      <section className="bg-white dark:bg-[#10141F] border-y border-slate-200/70 dark:border-white/10 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Community Drives
              </p>
              <h2 className="text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
                Featured Donation Camps
              </h2>
            </div>
            <Link to="/donation-camps" className="text-sm font-semibold text-[#C62828] hover:underline">
              See all camps
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {camps.slice(0, 3).map((camp) => (
              <div
                key={camp._id}
                className="rounded-card border border-slate-200 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#171C2B] p-5 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <Calendar className="h-3 w-3" />
                    {new Date(camp.date).toLocaleDateString()} • {camp.time}
                  </span>
                  <h3 className="text-base font-bold text-[#171717] dark:text-white mt-3">
                    {camp.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{camp.organizer}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#C62828] shrink-0 mt-0.5" />
                    {camp.address}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {camp.totalSlots - (camp.registeredUsers?.length || 0)} slots open
                  </span>
                  <Link
                    to="/donation-camps"
                    className="font-bold text-[#C62828] hover:underline"
                  >
                    Register →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Animated Donor Statistics & Success Stories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-[24px] bg-gradient-to-br from-[#171717] via-[#2b0b10] to-[#11151d] p-8 sm:p-12 text-white mb-14">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            {[
              { icon: Users, value: '2dsphere', label: 'Geospatial Donor Index' },
              { icon: Activity, value: '< 30s', label: 'Real-Time Socket Dispatch' },
              { icon: Droplets, value: '8 Groups', label: 'Full ABO/Rh Compatibility' },
              { icon: Heart, value: '100%', label: 'Hospital-Verified Requests' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="space-y-2">
                  <Icon className="h-6 w-6 text-red-400 mx-auto" />
                  <p className="text-3xl sm:text-4xl font-black">{stat.value}</p>
                  <p className="text-xs sm:text-sm text-slate-300">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        <h2 className="text-2xl font-extrabold text-[#171717] dark:text-white mb-6">
          Coordination Impact Stories (Simulated)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STORIES.map((s) => (
            <div
              key={s.author}
              className="rounded-card bg-white dark:bg-[#141824] border border-slate-200 dark:border-white/10 p-6 shadow-card flex flex-col justify-between"
            >
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed italic">
                “{s.quote}”
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#171717] dark:text-white">{s.author}</span>
                <span className="rounded-full bg-red-50 dark:bg-red-950/50 px-2.5 py-0.5 font-bold text-[#C62828]">
                  {s.tag}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
