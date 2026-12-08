// Short POS sound cues (same tones as the original SHIDA POS). Never throws.
let ctx = null;
export function playBeep(type = 'success') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = ctx || new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t0 = ctx.currentTime;
    const tone = (freq, at, dur, vol = 0.035, wave = 'sine', end = null) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = wave; o.frequency.setValueAtTime(freq, at);
      if (end) o.frequency.exponentialRampToValueAtTime(end, at + dur);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + dur + 0.01);
    };
    const click = (at, dur = 0.025, vol = 0.012) => {
      const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const s = ctx.createBufferSource(); const g = ctx.createGain(); const f = ctx.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 1800; s.buffer = buf; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(at); s.stop(at + dur);
    };
    switch (type) {
      case 'tab': case 'click': click(t0, 0.018, 0.009); tone(1150, t0, 0.035, 0.009); break;
      case 'login': click(t0); tone(520, t0 + 0.025, 0.085, 0.026); tone(780, t0 + 0.115, 0.11, 0.024); break;
      case 'sale': click(t0, 0.035, 0.025); tone(880, t0 + 0.025, 0.11, 0.035, 'triangle'); tone(1174.66, t0 + 0.14, 0.16, 0.03); tone(1567.98, t0 + 0.14, 0.13, 0.012); break;
      case 'error': tone(240, t0, 0.13, 0.035, 'square', 185); tone(185, t0 + 0.16, 0.13, 0.03, 'square', 145); break;
      case 'warning': tone(440, t0, 0.1, 0.024, 'triangle'); tone(440, t0 + 0.15, 0.1, 0.024, 'triangle'); break;
      default: click(t0, 0.02, 0.012); tone(740, t0 + 0.02, 0.075, 0.026); tone(988, t0 + 0.105, 0.09, 0.024);
    }
  } catch { /* audio must never block the POS */ }
}
