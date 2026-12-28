const SOUND_PREF_KEY = 'smartdon_studio_sound_v1';

export function isStudioSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_PREF_KEY) !== 'muted';
  } catch {
    return true;
  }
}

export function setStudioSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'on' : 'muted');
  } catch {
    // Ignore storage issues
  }
}

/**
 * Plays a loud, crisp three-note studio chime via Web Audio API when new Paystack
 * payments arrive or orders auto-approve. Uses a dynamics compressor limiter and
 * richer harmonics so it cuts through clearly on phone and laptop speakers.
 */
export function playStudioAlertChime(): void {
  if (!isStudioSoundEnabled()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    // Gentle limiter so high gain sounds full and loud without clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, now);
    compressor.knee.setValueAtTime(10, now);
    compressor.ratio.setValueAtTime(6, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.15, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.95, now);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const playBellNote = (
      freq: number,
      startOffset: number,
      duration: number,
      peakGain: number,
    ) => {
      // Fundamental tone (triangle cuts through small speakers much better than sine)
      const mainOsc = ctx.createOscillator();
      const mainGain = ctx.createGain();
      mainOsc.type = 'triangle';
      mainOsc.frequency.setValueAtTime(freq, now + startOffset);
      mainGain.gain.setValueAtTime(0.0001, now + startOffset);
      mainGain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      mainOsc.connect(mainGain);
      mainGain.connect(compressor);
      mainOsc.start(now + startOffset);
      mainOsc.stop(now + startOffset + duration + 0.03);

      // Bright octave overtone for unmistakable alert presence
      const overOsc = ctx.createOscillator();
      const overGain = ctx.createGain();
      overOsc.type = 'sine';
      overOsc.frequency.setValueAtTime(freq * 2, now + startOffset);
      overGain.gain.setValueAtTime(0.0001, now + startOffset);
      overGain.gain.exponentialRampToValueAtTime(peakGain * 0.4, now + startOffset + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration * 0.8);
      overOsc.connect(overGain);
      overGain.connect(compressor);
      overOsc.start(now + startOffset);
      overOsc.stop(now + startOffset + duration + 0.03);
    };

    // Crisp ascending payment alert (E5 -> A5 -> E6), repeated once for extra clarity
    playBellNote(659.25, 0.0, 0.28, 0.72); // E5
    playBellNote(880.0, 0.13, 0.34, 0.76); // A5
    playBellNote(1318.51, 0.26, 0.48, 0.8); // E6
    playBellNote(1318.51, 0.56, 0.52, 0.65); // E6 confirm ring

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1450);
  } catch {
    // Ignore autoplay / audio context restrictions
  }
}
