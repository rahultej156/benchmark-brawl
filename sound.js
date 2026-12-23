// All sounds are made in the browser. No audio files.
const Snd = (() => {
  let ac,
    out,
    music,
    noiseBuf,
    muted = false,
    tune = null,
    beat = 0,
    next = 0,
    timer = 0;
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createGain();
      out.gain.value = muted ? 0 : 0.5;
      out.connect(ac.destination);
      music = ac.createGain();
      music.gain.value = 0.34;
      music.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function tone(type, a, b, len, vol, at = 0, to = out) {
    const t = ac.currentTime + at,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(a, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  function noise(len, vol, f0, f1, at = 0, to = out, type = 'bandpass') {
    const t = ac.currentTime + at,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noiseBuf;
    s.loop = true;
    f.type = type;
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(to);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len + 0.02);
  }
  const lib = {
    jab() {
      noise(0.09, 0.7, 1800, 500);
      tone('square', 260, 90, 0.08, 0.25);
    },
    heavy() {
      noise(0.2, 1, 1200, 160);
      tone('sine', 190, 40, 0.24, 0.9);
    },
    swish() {
      noise(0.1, 0.16, 900, 2600);
    },
    swing() {
      noise(0.2, 0.26, 500, 2200);
    },
    block() {
      tone('triangle', 720, 520, 0.09, 0.45);
      tone('square', 1080, 900, 0.05, 0.12);
    },
    break() {
      for (let i = 0; i < 5; i++) tone('square', 900 - i * 130, 300, 0.12, 0.2, i * 0.05);
    },
    jump() {
      tone('triangle', 240, 560, 0.13, 0.3);
    },
    thud() {
      tone('sine', 120, 40, 0.16, 0.7);
      noise(0.1, 0.3, 300, 100);
    },
    ko() {
      noise(0.7, 1, 900, 60, 0, out, 'lowpass');
      tone('sine', 220, 28, 0.8, 1);
    },
    super() {
      for (let i = 0; i < 6; i++) tone('sawtooth', 220 * 1.26 ** i, 220 * 1.26 ** i * 1.4, 0.16, 0.13, i * 0.05);
    },
    throw() {
      tone('triangle', 420, 820, 0.14, 0.3);
      noise(0.12, 0.2, 700, 2400);
    },
    fall() {
      tone('sine', 1300, 260, 0.34, 0.2);
    },
    blip() {
      tone('square', 640 + Math.random() * 300, 700, 0.05, 0.16);
    },
    paper() {
      noise(0.3, 0.5, 2600, 4800);
    },
    rocket() {
      noise(0.5, 0.8, 300, 1300);
      tone('sawtooth', 80, 240, 0.4, 0.2);
    },
    splash() {
      noise(0.35, 0.6, 1400, 300);
    },
    wave() {
      noise(1.1, 0.9, 240, 1300);
    },
    wind() {
      noise(0.6, 0.7, 500, 1500);
      noise(0.5, 0.4, 1300, 600, 0.1);
    },
    hoof() {
      tone('sine', 190, 80, 0.06, 0.5);
      tone('sine', 170, 70, 0.06, 0.5, 0.07);
    },
    error() {
      tone('square', 330, 330, 0.16, 0.26);
      tone('square', 220, 220, 0.3, 0.26, 0.17);
    },
    item() {
      [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.13, 0.34, i * 0.07));
    },
    no() {
      tone('square', 170, 130, 0.13, 0.2);
    },
    tick() {
      tone('square', 980, 980, 0.04, 0.2);
    },
    pick() {
      tone('triangle', 520, 780, 0.08, 0.3);
    },
    ready() {
      tone('triangle', 440, 440, 0.2, 0.4);
    },
    fight() {
      [440, 660, 880].forEach(f => tone('sawtooth', f, f, 0.36, 0.14));
    },
    win() {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.2, 0.4, i * 0.11));
    },
  };
  // short loops: b = bass notes, l = melody, as steps above a base note. '.' is a rest
  const TUNES = {
    park: { bpm: 132, base: 98, b: '0.0.7.0.5.5.7.7.', l: '0.4.7..9..7.4...2.4.5..7..4.2...' },
    shop: { bpm: 120, base: 87, b: '0..00.3.5..50.7.', l: '7.7.5.3.0...3.5.7.a.7.5.3...0...' },
    bus: { bpm: 126, base: 92, b: '0.0.0.7.3.3.5.7.', l: '0..3..7..a.7..5...3..5..7...3...' },
  };
  function sched() {
    if (!ac || !tune || ac.state !== 'running') return;
    const T = TUNES[tune],
      len = 60 / T.bpm / 2;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.25) {
      const at = next - ac.currentTime,
        n = s => T.base * 2 ** (parseInt(s, 16) / 12),
        b = T.b[beat % T.b.length],
        l = T.l[beat % T.l.length];
      if (b !== '.') tone('triangle', n(b), n(b), len * 1.5, 0.8, at, music);
      if (l !== '.' && beat % 128 > 31) tone('square', n(l) * 4, n(l) * 4, len * 1.3, 0.16, at, music);
      if (beat % 4 === 0) tone('sine', 130, 40, 0.12, 1, at, music);
      if (beat % 4 === 2) noise(0.09, 0.5, 1900, 1200, at, music);
      if (beat % 2) noise(0.03, 0.18, 7000, 8000, at, music);
      beat++;
      next += len;
    }
  }
  return {
    wake,
    play(n) {
      if (ac && !muted && ac.state === 'running' && lib[n]) lib[n]();
    },
    music(t) {
      tune = t;
      beat = 0;
      clearInterval(timer);
      if (t) timer = setInterval(sched, 70);
    },
    mute(m) {
      muted = m;
      if (out) out.gain.value = m ? 0 : 0.5;
    },
    get muted() {
      return muted;
    },
  };
})();
