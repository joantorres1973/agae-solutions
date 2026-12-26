// src/lib/reminder-sound.ts
// Sintetizador sutil y agradable (Web Audio API) para recordatorios de Agenda y Campanita

const SOUND_PREF_KEY = 'agae_reminder_sound_enabled_v1';

let sharedAudioCtx: AudioContext | null = null;
let lastChimeAt = 0;

export function isReminderSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(SOUND_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setReminderSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('agae-reminder-sound-pref-changed', { detail: enabled }));
  } catch {}
}

/**
 * Reproduce un tono sutil y cálido de dos notas (E5 -> B5) tipo campanita suave.
 * Respeta la preferencia del usuario y aplica un cooldown mínimo para no saturar.
 */
export function playGentleReminderChime(force = false): void {
  if (typeof window === 'undefined') return;
  if (!force && !isReminderSoundEnabled()) return;

  const nowMs = Date.now();
  if (!force && nowMs - lastChimeAt < 2500) return;
  lastChimeAt = nowMs;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const start = ctx.currentTime + 0.02;

    const scheduleNote = (freq: number, offset: number, duration: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + offset);

      gain.gain.setValueAtTime(0.0001, start + offset);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start + offset);
      osc.stop(start + offset + duration + 0.02);
    };

    // Dos notas armónicas suaves (Mi5 y Si5) con armónico muy sutil
    scheduleNote(659.25, 0, 0.42, 0.065);
    scheduleNote(1318.5, 0, 0.3, 0.015);
    scheduleNote(987.77, 0.14, 0.55, 0.055);
  } catch {
    // Silenciar si el navegador bloquea autoplay antes de interacción del usuario
  }
}
