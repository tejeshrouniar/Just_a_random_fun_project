/* Procedural Web Audio engine & sound effects — zero external audio files. */

export class GameAudio {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private screechGain: GainNode | null = null;
  private muted = false;
  private unlocked = false;

  unlock() {
    if (this.unlocked || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;
      this.unlocked = true;

      // Engine loop
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 58;

      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.value = 29;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      sub.start();

      this.engineOsc = osc;
      this.engineSub = sub;
      this.engineGain = gain;

      // Tire screech filtered noise
      const bufferSize = ctx.sampleRate * 1.5;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1250;
      bandpass.Q.value = 4.5;

      const sGain = ctx.createGain();
      sGain.gain.value = 0;

      noise.connect(bandpass);
      bandpass.connect(sGain);
      sGain.connect(ctx.destination);
      noise.start();
      this.screechGain = sGain;
    } catch {
      // Ignore autoplay or restricted audio environments.
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted && this.ctx) {
      this.engineGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.screechGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  isMuted() {
    return this.muted;
  }

  updateEngine(speedRatio: number, isDrifting: boolean, isBoosting: boolean, active: boolean) {
    if (!this.ctx || !this.engineOsc || !this.engineSub || !this.engineGain || !this.screechGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.screechGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const clamped = Math.min(Math.max(speedRatio, 0), 1.4);
    const freq = 52 + clamped * 95 + (isBoosting ? 24 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineSub.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.032 + clamped * 0.032, now, 0.08);

    const screech = isDrifting && clamped > 0.25 ? 0.035 : 0;
    this.screechGain.gain.setTargetAtTime(screech, now, 0.04);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    delay = 0,
  ) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCoin() {
    this.playTone(880, 1320, 0.12, 0.08, 'sine');
    this.playTone(1320, 1760, 0.16, 0.06, 'sine', 0.05);
  }

  playBoost() {
    this.playTone(220, 620, 0.28, 0.07, 'sawtooth');
  }

  playCheckpoint() {
    this.playTone(587.33, 587.33, 0.11, 0.07, 'triangle');
    this.playTone(880, 880, 0.16, 0.06, 'triangle', 0.07);
  }

  playLap() {
    this.playTone(523.25, 523.25, 0.14, 0.09, 'triangle', 0);
    this.playTone(659.25, 659.25, 0.14, 0.09, 'triangle', 0.09);
    this.playTone(783.99, 783.99, 0.18, 0.09, 'triangle', 0.18);
    this.playTone(1046.5, 1046.5, 0.3, 0.09, 'triangle', 0.27);
  }

  playFinish() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playTone(f, f, 0.38, 0.09, 'triangle', i * 0.09);
    });
  }

  playBump(strength = 1) {
    const vol = Math.min(0.11, 0.04 + strength * 0.04);
    this.playTone(120, 42, 0.14, vol, 'square');
  }

  playCountdown(go: boolean) {
    if (go) {
      this.playTone(880, 1046.5, 0.28, 0.1, 'triangle');
    } else {
      this.playTone(440, 440, 0.18, 0.08, 'triangle');
    }
  }

  dispose() {
    try {
      this.engineOsc?.stop();
      this.engineSub?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.screechGain = null;
    this.unlocked = false;
  }
}
