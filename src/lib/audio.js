// Web Audio API Synthesizer & Speech Pronunciation
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.enabled = true;
  }

  init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // Everything plays through a limiter and a make-up gain: loud enough to hear
        // on laptop and phone speakers, without distorting when sounds overlap.
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.knee.value = 6;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.15;
        const master = this.ctx.createGain();
        master.gain.value = 1.5;
        limiter.connect(master);
        master.connect(this.ctx.destination);
        this.out = limiter;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setEnabled(state) {
    this.enabled = state;
  }

  // One note: a main oscillator plus a quieter overtone, with a quick attack and a smooth fade.
  note(freq, start, length, { type = 'triangle', level = 0.5, overtone = 2, overtoneLevel = 0.3, slideTo } = {}) {
    const t = this.ctx.currentTime + start;
    const voices = [[type, 1, level]];
    if (overtone) voices.push(['sine', overtone, level * overtoneLevel]);
    for (const [wave, mult, peak] of voices) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq * mult, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo * mult, t + length * 0.8);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain);
      gain.connect(this.out);
      osc.start(t);
      osc.stop(t + length + 0.05);
    }
  }

  play(fn) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state !== 'running') {
        this.ctx.resume().then(fn).catch(() => {});
        return;
      }
      fn();
    } catch {
      // Audio may be unavailable until the user interacts with the page
    }
  }

  // Correct answer: a bright two-note "ding-ding".
  playSuccess() {
    this.play(() => {
      this.note(880, 0, 0.22, { level: 0.55 });
      this.note(1318.5, 0.09, 0.4, { level: 0.6 });
    });
  }

  // Wrong answer: a clear falling "bonk", pitched high enough for small speakers.
  playError() {
    this.play(() => {
      this.note(392, 0, 0.18, { type: 'square', level: 0.32, overtone: 1.5, overtoneLevel: 0.4 });
      this.note(311.1, 0.14, 0.38, { type: 'square', level: 0.32, overtone: 1.5, overtoneLevel: 0.4, slideTo: 261.6 });
    });
  }

  // Three or more right in a row: a quick rising run.
  playStreak() {
    this.play(() => {
      [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.note(f, i * 0.07, 0.28, { level: 0.5 }));
    });
  }

  // Lesson complete: a short fanfare that ends on a held chord with a sparkle on top.
  playFanfare() {
    this.play(() => {
      const run = [523.25, 659.25, 783.99, 1046.5];
      run.forEach((f, i) => this.note(f, i * 0.11, 0.3, { level: 0.5 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => this.note(f, 0.5, 1.3, { level: 0.28, overtoneLevel: 0.15 }));
      [2093, 2637, 3136, 2637, 3136].forEach((f, i) => this.note(f, 0.6 + i * 0.09, 0.25, { type: 'sine', level: 0.16, overtone: 0 }));
    });
  }

  // options: { rate, onEnd } — onEnd runs when speech finishes or fails.
  speak(text, lang = 'spanish', { rate = 0.9, onEnd } = {}) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) { onEnd?.(); return; }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.volume = 1; // the maximum the browser allows
      if (onEnd) { utterance.onend = onEnd; utterance.onerror = onEnd; }

      const langCodeMap = {
        spanish: ['es-ES', 'es-MX', 'es'],
        french: ['fr-FR', 'fr-CA', 'fr'],
        german: ['de-DE', 'de-AT', 'de'],
        japanese: ['ja-JP', 'ja'],
        mandarin: ['zh-CN', 'zh-TW', 'zh'],
        portuguese: ['pt-PT', 'pt-BR', 'pt'],
        swedish: ['sv-SE', 'sv'],
        finnish: ['fi-FI', 'fi'],
        igbo: ['ig-NG', 'en-NG', 'en'],
        hausa: ['ha-NG', 'ha', 'en-NG', 'en'],
        pidgin: ['en-NG', 'en-ZA', 'en-GB', 'en'],
        yoruba: ['yo-NG', 'en-NG', 'en']
      };

      const preferredCodes = langCodeMap[lang] || ['en-US'];
      utterance.lang = preferredCodes[0];

      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const matchingVoice = voices.find(v => 
          preferredCodes.some(code => v.lang.toLowerCase().startsWith(code.toLowerCase()))
        );
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error:", e);
      onEnd?.();
    }
  }
}

export const soundEngine = new SoundEngine();
