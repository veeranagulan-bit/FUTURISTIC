// Web Audio API incoming-call style ringtone & vibration controller

let audioCtx = null;
let ringInterval = null;
let vibrateInterval = null;

export function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  } catch {
    // Ignore audio unlock errors
  }
}

function playRingBurst() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    // Classic dual-tone phone ring burst (two short rings)
    [0, 0.35].forEach((offset) => {
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(440, now + offset);
      osc2.frequency.setValueAtTime(480, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.03);
      gain.gain.setValueAtTime(0.35, now + offset + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);

      osc1.start(now + offset);
      osc2.start(now + offset);
      osc1.stop(now + offset + 0.3);
      osc2.stop(now + offset + 0.3);
    });
  } catch {
    // Ignore if browser blocked autoplay prior to interaction
  }
}

export function startEmergencyRingtone() {
  stopEmergencyRingtone();
  playRingBurst();
  ringInterval = setInterval(playRingBurst, 1800);

  if (navigator.vibrate) {
    navigator.vibrate([500, 250, 500, 250]);
    vibrateInterval = setInterval(() => {
      navigator.vibrate([500, 250, 500, 250]);
    }, 1800);
  }
}

export function stopEmergencyRingtone() {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
  if (vibrateInterval) {
    clearInterval(vibrateInterval);
    vibrateInterval = null;
  }
  if (navigator.vibrate) {
    navigator.vibrate(0);
  }
}
