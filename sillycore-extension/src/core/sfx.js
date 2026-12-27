/**
 * SillyCore — Optional Tactile SFX Engine (v1.1.0)
 *
 * Pure Web Audio API micro-synthesizer (zero external files, zero network calls).
 * Disabled by default (`settings.sfx.enabled = false`) for total silence unless opted in.
 */

import { storage } from './storage.js';

export const SFX_TYPES = {
  tap: { id: 'tap', label: 'แตะปุ่ม (Glass Tap)' },
  toggle: { id: 'toggle', label: 'สวิตช์ (Switch Snap)' },
  success: { id: 'success', label: 'สำเร็จ (Harmonic Chime)' },
  ping: { id: 'ping', label: 'แจ้งเตือน (Phone Ping)' },
  unlock: { id: 'unlock', label: 'ปลดล็อก (Crystal Unlock)' },
};

let sharedAudioCtx = null;

function getAudioContextSafe() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(ctx, { freq = 520, endFreq = null, type = 'sine', start = 0, duration = 0.06, gain = 0.14 }) {
  const now = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0005, gain), now + Math.min(0.012, duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.015);
}

function synthesize(type, volume = 0.35) {
  const ctx = getAudioContextSafe();
  if (!ctx) return false;
  const v = Math.max(0.05, Math.min(1, Number(volume) || 0.35));

  switch (type) {
    case 'toggle':
      playTone(ctx, { freq: 380, endFreq: 560, type: 'triangle', start: 0, duration: 0.055, gain: 0.16 * v });
      playTone(ctx, { freq: 680, endFreq: 720, type: 'sine', start: 0.032, duration: 0.05, gain: 0.1 * v });
      return true;
    case 'success':
      playTone(ctx, { freq: 523.25, type: 'sine', start: 0, duration: 0.09, gain: 0.16 * v });
      playTone(ctx, { freq: 659.25, type: 'sine', start: 0.065, duration: 0.11, gain: 0.16 * v });
      playTone(ctx, { freq: 783.99, type: 'triangle', start: 0.13, duration: 0.16, gain: 0.14 * v });
      return true;
    case 'ping':
      playTone(ctx, { freq: 880, endFreq: 1174.66, type: 'sine', start: 0, duration: 0.09, gain: 0.15 * v });
      playTone(ctx, { freq: 1318.5, type: 'sine', start: 0.08, duration: 0.14, gain: 0.11 * v });
      return true;
    case 'unlock':
      playTone(ctx, { freq: 440, type: 'triangle', start: 0, duration: 0.07, gain: 0.14 * v });
      playTone(ctx, { freq: 554.37, type: 'sine', start: 0.055, duration: 0.08, gain: 0.14 * v });
      playTone(ctx, { freq: 659.25, type: 'sine', start: 0.11, duration: 0.09, gain: 0.14 * v });
      playTone(ctx, { freq: 880, type: 'sine', start: 0.165, duration: 0.18, gain: 0.16 * v });
      return true;
    case 'tap':
    default:
      playTone(ctx, { freq: 620, endFreq: 420, type: 'triangle', start: 0, duration: 0.042, gain: 0.13 * v });
      return true;
  }
}

/**
 * Play a tactile SFX if the user enabled Optional Tactile SFX in Settings.
 */
export function playSfx(type = 'tap', settingsOverride = null) {
  const sfxCfg = settingsOverride?.sfx || storage.getGlobalSettings()?.sfx || { enabled: false, volume: 0.35 };
  if (!sfxCfg.enabled) return false;
  return synthesize(type, sfxCfg.volume);
}

/**
 * Preview a tactile SFX immediately (for the Settings test button).
 */
export function playSfxPreview(type = 'success', volume = 0.35) {
  return synthesize(type, volume);
}
