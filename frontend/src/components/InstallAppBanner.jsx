import React, { useEffect, useState } from 'react';
import { BellRing, Download, Smartphone, X } from 'lucide-react';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [notifPerm, setNotifPerm] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  };

  if (dismissed || (!deferredPrompt && notifPerm === 'granted')) return null;

  return (
    <div className="bg-[#171717] text-white border-b border-white/10 px-4 py-2 text-xs">
      <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-red-400 shrink-0" />
          <span>
            <strong>BloodConnect Mobile App (PWA):</strong> Install on your phone for instant
            donor alerts &amp; live tracking.
          </span>
        </div>
        <div className="flex items-center gap-2">
          {notifPerm !== 'granted' && typeof Notification !== 'undefined' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 font-semibold"
            >
              <BellRing className="h-3.5 w-3.5 text-amber-300" /> Enable Phone Alerts
            </button>
          )}
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C62828] hover:bg-red-700 px-3 py-1 font-bold"
            >
              <Download className="h-3.5 w-3.5" /> Install App
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 text-slate-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
