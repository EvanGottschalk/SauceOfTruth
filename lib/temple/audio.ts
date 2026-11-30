// Plays the Temple's sound effects (config/sound.ts) with the Web Audio API. Browser-only.
// The AudioContext is created on first use, which is always right after a click or key press,
// so browsers allow it to start.
import { SOUND_CONFIG, SOUND_EFFECTS, type SoundName } from '@config/sound';

const MS = 1_000;
let context: AudioContext | null = null;

export function playSound(name: SoundName): void {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    const t0 = context.currentTime;
    const attack = SOUND_CONFIG.attackMs / MS;
    const release = SOUND_CONFIG.releaseMs / MS;
    for (const note of SOUND_EFFECTS[name]) {
      const start = t0 + note.atMs / MS;
      const end = start + note.durMs / MS;
      const peak = SOUND_CONFIG.volume * (note.gain ?? 1);
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = note.wave;
      osc.frequency.value = note.freq;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + attack);
      gain.gain.setValueAtTime(peak, Math.max(start + attack, end - release));
      gain.gain.linearRampToValueAtTime(0, end);
      osc.connect(gain).connect(context.destination);
      osc.start(start);
      osc.stop(end);
    }
  } catch {
    // Audio is a nicety; never let it break the Temple
  }
}
