// Sound effects for the Temple: short chiptune phrases synthesized in the browser with the
// Web Audio API (lib/temple/audio.ts), so there are no audio files. All original.
// Sound is OFF by default; the header toggle turns it on and the choice is remembered.

export type SoundName = 'ask' | 'answered' | 'silent' | 'verdict' | 'error';

export interface SoundNote {
  freq: number; // Hz
  atMs: number; // Start, from the beginning of the effect
  durMs: number;
  wave: OscillatorType; // 'square' | 'triangle' | 'sawtooth' | 'sine'
  gain?: number; // Relative loudness (default 1)
}

// Note frequencies (equal temperament, A4 = 440 Hz).
const NOTE = {
  G3: 196.0,
  C4: 261.63,
  Eb4: 311.13,
  E4: 329.63,
  G4: 392.0,
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  C6: 1046.5,
  D6: 1174.66,
} as const;

export const SOUND_EFFECTS: Record<SoundName, readonly SoundNote[]> = {
  // The question is sent: a rising call to the council
  ask: [
    { freq: NOTE.C5, atMs: 0, durMs: 80, wave: 'square' },
    { freq: NOTE.E5, atMs: 80, durMs: 80, wave: 'square' },
    { freq: NOTE.G5, atMs: 160, durMs: 140, wave: 'square' },
  ],
  // A wizard has spoken: a bright two-note chime
  answered: [
    { freq: NOTE.A5, atMs: 0, durMs: 60, wave: 'triangle' },
    { freq: NOTE.D6, atMs: 55, durMs: 110, wave: 'triangle' },
  ],
  // A wizard stayed silent: a low, soft thud
  silent: [{ freq: NOTE.G3, atMs: 0, durMs: 180, wave: 'triangle', gain: 0.8 }],
  // The Sauce speaks its verdict: a short fanfare
  verdict: [
    { freq: NOTE.C5, atMs: 0, durMs: 90, wave: 'square' },
    { freq: NOTE.E5, atMs: 90, durMs: 90, wave: 'square' },
    { freq: NOTE.G5, atMs: 180, durMs: 90, wave: 'square' },
    { freq: NOTE.C6, atMs: 270, durMs: 320, wave: 'square' },
    { freq: NOTE.C4, atMs: 270, durMs: 320, wave: 'triangle', gain: 0.7 },
  ],
  // Something went wrong: a falling minor phrase
  error: [
    { freq: NOTE.G4, atMs: 0, durMs: 120, wave: 'square', gain: 0.8 },
    { freq: NOTE.Eb4, atMs: 120, durMs: 120, wave: 'square', gain: 0.8 },
    { freq: NOTE.C4, atMs: 240, durMs: 240, wave: 'square', gain: 0.8 },
  ],
};

export const SOUND_CONFIG = {
  storageKey: 'sot:sound:v1', // localStorage key for the on/off choice
  storedOnValue: 'on', // Value stored when sound is on (nothing is stored when it's off)
  volume: 0.06, // Master volume, 0–1. Square waves are loud, so keep this low.
  attackMs: 5, // Fade-in per note (prevents clicks)
  releaseMs: 40, // Fade-out per note
  confirmSound: 'answered', // Played when sound is switched on
} as const satisfies {
  storageKey: string;
  storedOnValue: string;
  volume: number;
  attackMs: number;
  releaseMs: number;
  confirmSound: SoundName;
};
