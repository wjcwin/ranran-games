/**
 * AudioSynthesizer.js
 * 基于 Web Audio API 的低功耗高清音频合成引擎
 */

class AudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.sfxVolume = 0.8;
  }

  init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
  }

  setVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  playPop() {
    this.init();
    if (this.isMuted || !this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sine';
      const now = this.ctx.currentTime;

      // 温暖柔和的音效过渡 (300Hz -> 80Hz)
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

      gainNode.gain.setValueAtTime(this.sfxVolume * 0.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, now);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {
      console.warn('Audio synthesis error:', e);
    }
  }

  playSparkle() {
    this.init();
    if (this.isMuted || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const pitches = [800, 1200, 1600];

      // 琶音音序 (叮铃铃魔法星光效果)
      pitches.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle';
        const startTime = now + idx * 0.06;
        const duration = 0.15;

        osc.frequency.setValueAtTime(freq, startTime);
        osc.frequency.exponentialRampToValueAtTime(freq / 2, startTime + duration);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(this.sfxVolume * 0.3, startTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration);
      });
    } catch (e) {
      console.warn('Audio synthesis error:', e);
    }
  }

  playChime(noteIndex) {
    this.init();
    if (this.isMuted || !this.ctx) return;

    try {
      // 优雅的 C 大调五声音阶 (C5, D5, E5, G5, A5, C6)
      const freqs = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
      const freq = freqs[noteIndex % freqs.length] || 523.25;

      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      // 双振荡器重叠合成清脆的八音盒木琴声
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now); // 高八度泛音

      const duration = 0.4;
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(this.sfxVolume * 0.4, now + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration);
      osc2.stop(now + duration);
    } catch (e) {
      console.warn('Audio synthesis error:', e);
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AudioSynthesizer };
} else {
  window.AudioSynthesizer = AudioSynthesizer;
}
