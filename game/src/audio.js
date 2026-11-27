// Procedural sound: every effect is a few WebAudio oscillators, no audio files and
// no network. The bank stays silent until the first user gesture unlocks it, and the
// M key toggles it. A low heartbeat thumps while the farmer is on the turkey's tail.

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, E5: 659.25, G5: 783.99 };

export function createAudio() {
  let context = null;
  let muted = false;
  let heartbeatTimer = null;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.16, when = 0, slideTo = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise(seconds, volume = 0.12, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.buffer = buffer;
    source.connect(gain).connect(ctx.destination);
    source.start(start);
  }

  return {
    /** Call from the first gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    toggleMuted() {
      muted = !muted;
      if (muted) this.stopHeartbeat();
      return muted;
    },
    get isMuted() {
      return muted;
    },
    /** Two-note gobble when a run starts. */
    gobble() {
      tone(NOTE.G4, 0.09, 'square', 0.1);
      tone(NOTE.E4, 0.12, 'square', 0.1, 0.1);
      tone(NOTE.G4, 0.1, 'square', 0.1, 0.22);
    },
    jump() {
      tone(280, 0.16, 'sine', 0.14, 0, 620);
    },
    pickup() {
      tone(NOTE.E5, 0.08, 'sine', 0.14);
      tone(NOTE.G5, 0.12, 'sine', 0.14, 0.07);
    },
    hit() {
      noise(0.18, 0.2);
      tone(140, 0.22, 'sawtooth', 0.16, 0, 60);
    },
    /** Two-tone alarm when the farmer spots the turkey. */
    spotted() {
      tone(NOTE.A4, 0.12, 'square', 0.12);
      tone(NOTE.A4, 0.12, 'square', 0.12, 0.14);
      tone(NOTE.C5, 0.18, 'square', 0.12, 0.28);
    },
    hidden() {
      tone(NOTE.C5, 0.1, 'sine', 0.1, 0, NOTE.G4);
    },
    slip() {
      tone(700, 0.35, 'sine', 0.12, 0, 180);
    },
    stage() {
      [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((freq, i) => tone(freq, 0.14, 'triangle', 0.14, i * 0.09));
    },
    /** Major fanfare when the turkey escapes. */
    escaped() {
      [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.15, i * 0.11));
    },
    /** Descending line when the farmer catches the turkey. */
    caught() {
      [NOTE.G4, NOTE.E4, NOTE.C4].forEach((freq, i) => tone(freq, 0.25, 'sawtooth', 0.12, i * 0.16));
    },
    /** Start the low thump while the farmer is on the turkey's tail. */
    startHeartbeat() {
      if (heartbeatTimer || muted) return;
      const thump = () => {
        tone(70, 0.12, 'sine', 0.2);
        tone(60, 0.1, 'sine', 0.16, 0.16);
        heartbeatTimer = setTimeout(thump, 620);
      };
      thump();
    },
    stopHeartbeat() {
      if (heartbeatTimer) {
        clearTimeout(heartbeatTimer);
        heartbeatTimer = null;
      }
    },
  };
}
