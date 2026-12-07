/**
 * Short interface cues generated with the Web Audio API.
 * No audio files are fetched. The context is created lazily after a user gesture,
 * and every call fails silently when audio is unavailable.
 */
type CueName = 'ready' | 'go' | 'hit' | 'miss' | 'best';

const CUE_SETTINGS: Record<CueName, { freq: number; duration: number; gain: number; type: OscillatorType }> = {
  ready: { freq: 440, duration: 0.08, gain: 0.08, type: 'sine' },
  go: { freq: 880, duration: 0.12, gain: 0.1, type: 'sine' },
  hit: { freq: 660, duration: 0.05, gain: 0.06, type: 'triangle' },
  miss: { freq: 180, duration: 0.09, gain: 0.07, type: 'sawtooth' },
  best: { freq: 990, duration: 0.18, gain: 0.1, type: 'sine' },
};

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) {
    try {
      context = new Ctor();
    } catch {
      return null;
    }
  }
  if (context.state === 'suspended') {
    void context.resume().catch(() => undefined);
  }
  return context;
}

export function playCue(name: CueName, options: { enabled: boolean; volume: number }): void {
  if (!options.enabled || options.volume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;
  const cue = CUE_SETTINGS[name];
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = cue.type;
    oscillator.frequency.value = cue.freq;
    gain.gain.value = cue.gain * Math.min(1, Math.max(0, options.volume));
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    const start = ctx.currentTime;
    oscillator.start(start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + cue.duration);
    oscillator.stop(start + cue.duration + 0.02);
  } catch {
    // Audio is a non-essential enhancement; never break a run because of it.
  }
}

/** Used by Settings to preview the cue system with the current volume. */
export function previewCue(volume: number): void {
  playCue('go', { enabled: true, volume });
}
