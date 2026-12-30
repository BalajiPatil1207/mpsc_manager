// Daily Routine & Real Repeating Alarm / Notification Scheduler (All 12 Slots)

export const DAILY_ROUTINE_SLOTS = [
  { id: 'r_wake', start: '06:00', end: '06:30', label: '6:00 - 6:30', title: 'Uthne, anghol, tayar hone', emoji: '⏰', category: 'routine' },
  { id: 'r_vocab', start: '06:30', end: '07:00', label: '6:30 - 7:00', title: 'Square Cube, Vocab', emoji: '🧠', category: 'study' },
  { id: 'r_maths', start: '07:00', end: '09:00', label: '7:00 - 9:00', title: 'Maths', emoji: '📐', category: 'study' },
  { id: 'r_break1', start: '09:00', end: '10:00', label: '9:00 - 10:00', title: 'Nashta + Typing', emoji: '⌨️', category: 'routine' },
  { id: 'r_eng', start: '10:00', end: '11:30', label: '10:00 - 11:30', title: 'English', emoji: '🔤', category: 'study' },
  { id: 'r_gk', start: '11:30', end: '13:00', label: '11:30 - 1:00', title: 'GK / GS, Lucent', emoji: '📚', category: 'study' },
  { id: 'r_lunch', start: '13:00', end: '15:00', label: '1:00 - 3:00', title: 'Jevan + zop', emoji: '😴', category: 'rest' },
  { id: 'r_reason', start: '15:00', end: '16:00', label: '3:00 - 4:00', title: 'Reasoning', emoji: '🧩', category: 'study' },
  { id: 'r_mathq', start: '16:00', end: '17:30', label: '4:00 - 5:30', title: 'Maths prashna', emoji: '✍️', category: 'study' },
  { id: 'r_walk', start: '17:30', end: '19:00', label: '5:30 - 7:00', title: 'Baher firne', emoji: '🚶', category: 'rest' },
  { id: 'r_rev', start: '19:00', end: '20:30', label: '7:00 - 8:30', title: 'Revision, chuklele prashna', emoji: '🔄', category: 'study' },
  { id: 'r_night', start: '20:30', end: '23:59', label: '8:30 pudhe', title: 'Jevan, gharche', emoji: '🏠', category: 'rest' }
];

const ROUTINE_DONE_PREFIX = 'cgl_routine_done_';
const ALARM_ENABLED_KEY = 'cgl_routine_alarm_enabled';
const LAST_FIRED_KEY = 'cgl_routine_last_fired';

let sharedAudioCtx = null;
let ringIntervalId = null;
let ringAutoStopTimer = null;

export const getTodayRoutineDateKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const toMinutes = (hhmm) => {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return h * 60 + m;
};

export const getActiveRoutineSlotId = (now = new Date()) => {
  const mins = now.getHours() * 60 + now.getMinutes();
  const match = DAILY_ROUTINE_SLOTS.find(s => mins >= toMinutes(s.start) && mins < toMinutes(s.end));
  return match ? match.id : null;
};

export const getRoutineDoneMap = () => {
  try {
    return JSON.parse(localStorage.getItem(`${ROUTINE_DONE_PREFIX}${getTodayRoutineDateKey()}`) || '{}');
  } catch {
    return {};
  }
};

export const toggleRoutineSlotDone = (slotId) => {
  const key = `${ROUTINE_DONE_PREFIX}${getTodayRoutineDateKey()}`;
  const map = getRoutineDoneMap();
  map[slotId] = !map[slotId];
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
  return map;
};

export const isRoutineAlarmEnabled = () => {
  try {
    const val = localStorage.getItem(ALARM_ENABLED_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
};

export const setRoutineAlarmEnabled = (enabled) => {
  try {
    localStorage.setItem(ALARM_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {}
};

// Unlock Web Audio on first user interaction so alarms never get silently blocked by Chrome/Android
export const unlockAlarmAudio = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
};

const playSingleAlarmBurst = (isWakeup = false) => {
  try {
    const ctx = unlockAlarmAudio();
    if (!ctx) return;
    // Crisp digital alarm cadence: beep-beep-beep-beep
    const freqs = isWakeup ? [980, 1240, 980, 1240] : [880, 1046, 880];
    freqs.forEach((freq, idx) => {
      const startAt = ctx.currentTime + idx * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isWakeup ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(isWakeup ? 0.35 : 0.25, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.14);
    });
  } catch {}
};

export const stopAlarmRing = () => {
  if (ringIntervalId) {
    clearInterval(ringIntervalId);
    ringIntervalId = null;
  }
  if (ringAutoStopTimer) {
    clearTimeout(ringAutoStopTimer);
    ringAutoStopTimer = null;
  }
  try {
    if (navigator.vibrate) navigator.vibrate(0);
  } catch {}
};

// Starts a real looping phone-like alarm ringtone until stopped (auto-stops after 45s)
export const startAlarmRing = (slot, sendNotificationFn) => {
  stopAlarmRing();
  const isWakeup = slot?.id === 'r_wake';

  // Play immediately + repeat every 1.4s
  playSingleAlarmBurst(isWakeup);
  ringIntervalId = setInterval(() => {
    playSingleAlarmBurst(isWakeup);
    try {
      if (navigator.vibrate) navigator.vibrate([350, 150, 350]);
    } catch {}
  }, 1400);

  // Vibrate on mobile right away
  try {
    if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
  } catch {}

  // Auto-stop safety after 45s
  ringAutoStopTimer = setTimeout(() => {
    stopAlarmRing();
  }, 45000);

  const notifTitle = isWakeup
    ? '⏰ Good Morning! 6:00 Zalet — Uth!'
    : `${slot.emoji} ${slot.label} — ${slot.title}`;
  const notifBody = isWakeup
    ? 'Anghol ani tayar hone chi vel zali! 6:30 pasun Square Cube & Vocab.'
    : `Aata "${slot.title}" chi vel zali ahe. Chala suru karu!`;

  if (sendNotificationFn) {
    sendNotificationFn(notifTitle, notifBody);
  }

  // Trigger visual ringing overlay across the app
  try {
    window.dispatchEvent(new CustomEvent('cgl_alarm_ring', { detail: slot }));
  } catch {}
};

export const playAlarmChime = (isWakeup = false) => {
  playSingleAlarmBurst(isWakeup);
};

export const checkRoutineAlarmTick = (sendNotificationFn) => {
  if (!isRoutineAlarmEnabled()) return null;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const hhmm = `${hh}:${mm}`;
  const slot = DAILY_ROUTINE_SLOTS.find(s => s.start === hhmm);
  if (!slot) return null;

  const fireToken = `${getTodayRoutineDateKey()}_${slot.id}`;
  if (localStorage.getItem(LAST_FIRED_KEY) === fireToken) return null;

  try {
    localStorage.setItem(LAST_FIRED_KEY, fireToken);
  } catch {}

  startAlarmRing(slot, sendNotificationFn);
  return slot;
};
