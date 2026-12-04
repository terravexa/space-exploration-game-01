// Synthesized sound: every effect is a small WebAudio oscillator/noise burst,
// generated at play time — no audio files, no network. Audio starts only after
// a user gesture (browsers require it); screenshot mode never enables it.
export function createAudio() {
  let ctx = null;
  let master = null;
  let enabled = true;
  const audio = {
    enable() {
      if (ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.12;
        master.connect(ctx.destination);
      } catch {
        ctx = null;
      }
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    get on() { return enabled && !!ctx; },
  };
  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || !enabled) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* audio is best-effort */ }
  }
  function noise(dur, vol, lowpass) {
    if (!ctx || !enabled) return;
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch { /* audio is best-effort */ }
  }
  audio.thrust = () => noise(0.12, 0.25, 900);
  audio.laser = () => tone(880, 0.12, 'square', 0.25, 220);
  audio.hit = () => { noise(0.18, 0.5, 500); tone(140, 0.2, 'sawtooth', 0.3, 60); };
  audio.explosion = () => { noise(0.5, 0.6, 400); tone(90, 0.5, 'sine', 0.4, 30); };
  audio.mine = () => tone(520, 0.08, 'sine', 0.3, 780);
  audio.coin = () => { tone(660, 0.09, 'sine', 0.3); setTimeout(() => tone(990, 0.12, 'sine', 0.3), 80); };
  audio.jump = () => { tone(220, 0.5, 'sine', 0.3, 1760); noise(0.4, 0.2, 2000); };
  audio.survey = () => { tone(440, 0.15, 'triangle', 0.3, 880); };
  audio.alarm = () => tone(330, 0.25, 'square', 0.2, 330);
  audio.win = () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.3), i * 140)); };
  audio.lose = () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sawtooth', 0.25), i * 160)); };
  return audio;
}
