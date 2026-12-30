// Daily Routine & 6:00 AM Smart Alarm / Notification Scheduler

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

// Gentle rising alarm chime using Web Audio API (no external audio file needed!)
export const playAlarmChime = (isWakeup = false) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isWakeup ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.22);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.5);
    });
  } catch {}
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

  const isWakeup = slot.id === 'r_wake';
  playAlarmChime(isWakeup);

  const notifTitle = isWakeup
    ? '⏰ Good Morning! 6:00 Zalet — Uth!'
    : `${slot.emoji} ${slot.label} — ${slot.title}`;
  const notifBody = isWakeup
    ? 'Anghol ani tayar hone chi vel zali! 6:30 pasun Square Cube & Vocab.'
    : `Aata "${slot.title}" chi vel zali ahe. Chala suru karu!`;

  if (sendNotificationFn) {
    sendNotificationFn(notifTitle, notifBody);
  }
  return slot;
};
