import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Droplets, HeartHandshake, Search, ShieldCheck, Activity } from 'lucide-react';
import BloodstreamScene from './BloodstreamScene';

const SPECTRUM_BARS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  height: 28 + ((i * 37 + i * i * 11) % 72),
  duration: `${3.6 + ((i * 7) % 19) * 0.12}s`,
  delay: `${-i * 0.19}s`,
  peak: i % 6 === 3,
}));

export default function AnimatedHero() {
  const [loadProgress, setLoadProgress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);

  return (
    <section className="relative min-h-[92vh] w-full overflow-hidden bg-[#11151d] text-white flex items-center">
      {/* 3D Bloodstream Canvas */}
      <BloodstreamScene
        showVisionHud={true}
        scrollResponsive={true}
        onLoadProgress={setLoadProgress}
        onReady={() => setSceneReady(true)}
      />

      {/* Cinematic readability gradient overlay */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0b0d15]/88 via-[#0b0d15]/48 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-32 pointer-events-none bg-gradient-to-t from-[#0b0d15] to-transparent" />

      {/* Smooth Scene Loading Indicator */}
      <AnimatePresence>
        {!sceneReady && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute bottom-6 right-6 z-30 flex items-center gap-3 rounded-full glass-dark px-4 py-2 text-xs font-medium text-slate-200"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#C62828] animate-ping" />
            <span>Initializing 3D Bloodstream… {loadProgress}%</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Foreground Content */}
      <div className="relative z-20 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-950/50 px-4 py-1.5 text-xs font-semibold tracking-wide text-red-200 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              SMART EMERGENCY BLOOD COORDINATION NETWORK
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.06]">
              <span className="block text-white">BloodConnect</span>
              <span className="block mt-2 font-serif italic font-normal text-3xl sm:text-5xl text-red-300">
                Every Drop Matters. Every Second Counts.
              </span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
              Connecting patients, voluntary donors, and verified hospitals in real time—with
              geospatial matching, instant SMS &amp; socket alerts, ETA tracking, and hospital-verified
              safety workflows.
            </p>

            {/* Primary CTAs — Emergency Request highly visible */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/emergency-request"
                className="inline-flex items-center gap-2.5 rounded-2xl bg-[#C62828] hover:bg-red-700 px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-blood-glow transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <AlertCircle className="h-5 w-5 animate-pulse" />
                Emergency Blood Request
              </Link>

              <Link
                to="/find-blood"
                className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md px-5 py-3.5 text-sm sm:text-base font-semibold text-white transition-all"
              >
                <Search className="h-4 w-4 text-red-300" />
                Find Blood
              </Link>

              <Link
                to="/become-donor"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600/90 hover:bg-emerald-500 px-5 py-3.5 text-sm sm:text-base font-semibold text-white transition-all"
              >
                <HeartHandshake className="h-4 w-4" />
                Become a Donor
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs sm:text-sm text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Hospital-Verified Requests
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Droplets className="h-4 w-4 text-red-400" />
                2dsphere Geospatial Matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-sky-300" />
                Live ETA &amp; SMS Alerts
              </span>
            </div>
          </motion.div>

          {/* Right-side Telemetry Card inspired by blood-lab.html .lab-sample */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="lg:col-span-5 hidden sm:block"
          >
            <div className="glass-dark rounded-[20px] p-6 space-y-5 max-w-md ml-auto">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-sky-300/90 font-semibold">
                    Live Coordination Telemetry
                  </p>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    Real-Time Matching Pulse
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ACTIVE
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <dt className="text-xs text-slate-400">Initial Radius</dt>
                  <dd className="text-xl font-bold text-white mt-0.5">
                    5 <span className="text-xs font-normal text-slate-400">km → 20 km</span>
                  </dd>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <dt className="text-xs text-slate-400">Alert Channels</dt>
                  <dd className="text-xl font-bold text-white mt-0.5">
                    4 <span className="text-xs font-normal text-slate-400">Socket/SMS/Push</span>
                  </dd>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <dt className="text-xs text-slate-400">Compatibility</dt>
                  <dd className="text-xl font-bold text-white mt-0.5">
                    8 <span className="text-xs font-normal text-slate-400">ABO/Rh Groups</span>
                  </dd>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <dt className="text-xs text-slate-400">Safety Gate</dt>
                  <dd className="text-xl font-bold text-emerald-400 mt-0.5">
                    100% <span className="text-xs font-normal text-slate-400">Verified</span>
                  </dd>
                </div>
              </dl>

              {/* Animated spectrum bars */}
              <div className="flex items-end gap-1 h-10 pt-1" aria-hidden="true">
                {SPECTRUM_BARS.map((bar) => (
                  <span
                    key={bar.id}
                    className={`flex-1 rounded-full spectrum-bar ${
                      bar.peak ? 'bg-red-500' : 'bg-sky-300/60'
                    }`}
                    style={{
                      height: `${bar.height}%`,
                      '--bar-duration': bar.duration,
                      '--bar-delay': bar.delay,
                    }}
                  />
                ))}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                BloodConnect coordinates verified requests and donor responses. Final clinical
                screening and compatibility testing are always performed by qualified blood-bank
                professionals.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
