/**
 * Web Audio API helpers for the robot simulation.
 * All sounds are synthesized client-side — no network calls, no native plugin.
 */

// ---------------------------------------------------------------------------
// Melody data (mirrors backend/app/robot.py MELODIES)
// Each entry: [frequency_hz, duration_ms]
// ---------------------------------------------------------------------------
export const MELODIES: Record<string, Array<[number, number]>> = {
  twinkle: [
    [262, 400], [262, 400], [392, 400], [392, 400],
    [440, 400], [440, 400], [392, 800],
    [349, 400], [349, 400], [330, 400], [330, 400],
    [294, 400], [294, 400], [262, 800],
  ],
  happy_birthday: [
    [262, 300], [262, 150], [294, 450], [262, 450],
    [349, 450], [330, 900],
    [262, 300], [262, 150], [294, 450], [262, 450],
    [392, 450], [349, 900],
  ],
  mario: [
    [659, 150], [659, 300], [659, 300],
    [523, 150], [659, 300], [784, 450],
    [392, 450],
  ],
  scale: [
    [262, 300], [294, 300], [330, 300], [349, 300],
    [392, 300], [440, 300], [494, 300], [523, 300],
  ],
  alarm: [
    [880, 200], [880, 200], [880, 200], [1047, 600],
  ],
};

// ---------------------------------------------------------------------------
// Shared AudioContext (lazy, singleton)
// ---------------------------------------------------------------------------
let _ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!_ctx || _ctx.state === 'closed') {
    _ctx = new AudioContext();
  }
  return _ctx;
}

/** Resume a suspended context (browsers require a user gesture first). */
function ensureRunning(ctx: AudioContext): void {
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => { /* silently ignore */ });
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Play a single tone at `freq` Hz for `durationMs` milliseconds.
 * Uses a square oscillator to mimic a buzzer.
 */
export function playTone(freq: number, durationMs: number): void {
  if (freq <= 0 || durationMs <= 0) return;
  const ctx = getCtx();
  ensureRunning(ctx);

  const now = ctx.currentTime;
  const durSec = Math.min(durationMs / 1000, 10);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.25, now);
  // Fade out in the last 30 ms to avoid clicks
  gain.gain.setValueAtTime(0.25, now + durSec - 0.03);
  gain.gain.linearRampToValueAtTime(0, now + durSec);

  osc.start(now);
  osc.stop(now + durSec);
}

/**
 * Schedule all notes of a melody on the audio timeline.
 * Notes play back-to-back asynchronously (non-blocking).
 */
export function playMelody(notes: Array<[number, number]>): void {
  if (!notes || notes.length === 0) return;
  const ctx = getCtx();
  ensureRunning(ctx);

  let time = ctx.currentTime;

  for (const [freq, durationMs] of notes) {
    if (freq > 0 && durationMs > 0) {
      const durSec = durationMs / 1000;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.25, time);
      gain.gain.setValueAtTime(0.25, time + durSec - 0.03);
      gain.gain.linearRampToValueAtTime(0, time + durSec);

      osc.start(time);
      osc.stop(time + durSec);
    }
    // 25 ms gap between notes so they are audibly distinct
    time += durationMs / 1000 + 0.025;
  }
}

/**
 * Immediately stop all audio by closing and resetting the AudioContext.
 */
export function stopSound(): void {
  if (_ctx) {
    _ctx.close().catch(() => { /* ignore */ });
    _ctx = null;
  }
}
