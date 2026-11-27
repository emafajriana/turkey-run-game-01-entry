// Turkey Run — tiny WebAudio synth. No audio files: every sound is an
// oscillator blip shaped in code, created lazily on the first user
// gesture (browsers block audio before one) and fully guarded so a
// headless run with no audio device never throws.
export function makeAudio() {
  const api = { muted: false, ctx: null };

  function ensure() {
    if (api.ctx) return api.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      api.ctx = new AC();
    } catch {
      api.ctx = null;
    }
    return api.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (api.muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      if (ctx) ctx.resume().catch(() => {});
      return;
    }
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Audio is decoration; a failure here must never break the game.
    }
  }

  api.playEvent = function playEvent(name) {
    if (name === 'jump') tone(420, 0.14, 'square', 0.07, 720);
    else if (name === 'corn') tone(880, 0.09, 'sine', 0.1, 1320);
    else if (name === 'feather') { tone(660, 0.1, 'sine', 0.1, 990); setTimeout(() => tone(990, 0.14, 'sine', 0.1, 1320), 70); }
    else if (name === 'pie') tone(520, 0.16, 'triangle', 0.12, 780);
    else if (name === 'hit') tone(160, 0.22, 'sawtooth', 0.14, 70);
    else if (name === 'zone') { tone(523, 0.12, 'triangle', 0.1); setTimeout(() => tone(659, 0.16, 'triangle', 0.1), 110); }
    else if (name === 'escaped') {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 130));
    } else if (name === 'caught') tone(220, 0.5, 'sawtooth', 0.12, 55);
    else if (name === 'start') tone(440, 0.1, 'triangle', 0.1, 660);
  };

  api.unlock = function unlock() { ensure(); };
  return api;
}
