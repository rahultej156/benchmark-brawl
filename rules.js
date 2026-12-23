// The fight rules. No drawing here, so whole fights can also run without a screen (see sim()).
// Units: the bench is W wide, y is 0 on the bench and negative in the air. 60 steps = 1 second.

const W = 1200,
  COST = 30,
  FAR = 640,
  ROUND_SECS = 60;
const G = {
  phase: 'menu',
  f: [],
  shots: [],
  items: [],
  fx: [],
  t: 0,
  pk: 0,
  stop: 0,
  shake: 0,
  round: 1,
  time: ROUND_SECS,
  nextItem: 600,
  sim: false,
  on() {},
};
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const fx = (type, x, y, o) => {
  if (!G.sim) G.fx.push({ type, x, y, k: 0, life: 24, ...o });
};
const say = (txt, x, y, o) => {
  if (!G.sim && !(o && o.combo)) G.fx = G.fx.filter(e => e.type !== 'say' || e.combo || Math.abs(e.x - x) > 190);
  fx('say', x, y, { txt, life: 52, col: '#fff', size: 34, ...o });
};
const snd = n => {
  if (!G.sim) Snd.play(n);
};

const MOVES = {
  jab: { st: 5, ac: 4, rc: 9, dmg: 4.2, rx: 86, kb: 4, stun: 16 },
  heavy: { st: 13, ac: 5, rc: 18, dmg: 9.5, rx: 120, kb: 9, stun: 24, launch: 1 },
  airhit: { st: 4, ac: 14, rc: 6, dmg: 7, rx: 84, kb: 6, stun: 20 },
};
for (const m of Object.values(MOVES)) m.len = m.st + m.ac + m.rc;

function pet(id, side, cpu) {
  return {
    id,
    d: PETS[id],
    side,
    x: side ? W / 2 + 190 : W / 2 - 190,
    y: 0,
    vx: 0,
    vy: 0,
    dir: side ? -1 : 1,
    hp: 100,
    lag: 100,
    en: 20,
    guard: 60,
    st: 'idle',
    k: 0,
    did: 0,
    chain: 0,
    combo: 0,
    comboT: 0,
    inv: 0,
    juggle: 0,
    stunT: 0,
    walk: 0,
    sub: 0,
    marks: 0,
    buf: {},
    hold: {},
    ai: cpu === null || cpu === undefined ? null : { lv: cpu, w: 20, hold: {}, seen: 0 },
  };
}
const other = f => G.f[1 - f.side];
const set = (f, st) => {
  f.st = st;
  f.k = 0;
};
const press = (f, a) => {
  f.buf[a] = 9;
};
const midX = f => f.x + f.dir * 60;

function shot(f, kind, o) {
  const s = {
    kind,
    own: f,
    to: other(f),
    x: midX(f),
    y: f.y - 66,
    vx: 0,
    vy: 0,
    ax: 0,
    g: 0,
    r: 24,
    dmg: 5,
    kb: 5,
    stun: 18,
    launch: 0,
    hits: 1,
    cd: 22,
    cool: 0,
    life: 220,
    k: 0,
    ...o,
  };
  s.dmg *= f.d.pow;
  G.shots.push(s);
  return s;
}
function rain(f, o, kind, n, k, gap, from, spread, dmg, r) {
  if (k >= from && (k - from) % gap === 0 && (k - from) / gap < n) {
    shot(f, kind, {
      x: clamp(o.x + rnd(-spread, spread), 40, W - 40),
      y: -640,
      vx: rnd(-0.6, 0.6),
      vy: 9,
      g: 0.25,
      r,
      dmg,
      kb: 5,
      stun: 22,
      launch: 1,
      big: 1,
      boom: 1,
    });
    snd('fall');
  }
}

// Special moves cost 30 tokens. Each has a length in steps and a function that runs every step.
const SPEC = {
  pinch: {
    len: 46,
    run(f, o, k) {
      if (k === 9) {
        f.ext = 1;
        f.did = 0;
        snd('paper');
      }
      if (k > 9 && k <= 21) f.ext = (k - 9) * 32;
      if (k > 30) f.ext = Math.max(0, 384 - (k - 30) * 26);
      if (k > 9 && k <= 24 && !f.did) {
        const dx = (o.x - f.x) * f.dir;
        if (dx > 0 && dx < 50 + f.ext && o.y > -70) f.did = hit(f, o, { dmg: 10.5, kb: 9, stun: 26 });
      }
    },
  },
  hexa: {
    len: 44,
    run(f, o, k) {
      if (k === 9 || k === 17 || k === 25) {
        shot(f, 'word', {
          txt: ['Sure!', 'Great', 'question'][(k - 9) / 8],
          vx: f.dir * 9.5,
          y: f.y - 74 + (k - 17),
          dmg: 4.3,
          kb: 3,
          stun: 18,
          r: 24,
        });
        snd('blip');
      }
    },
  },
  twins: {
    len: 32,
    run(f, o, k) {
      if (k === 11) {
        shot(f, 'banana', { vx: f.dir * 13, ax: -f.dir * 0.3, dmg: 6.5, hits: 2, cd: 26, life: 100, r: 26 });
        snd('throw');
      }
    },
  },
  orbit: {
    len: 52,
    run(f, o, k) {
      if (k === 10) snd('rocket');
      if (k >= 10 && k < 32) {
        f.vx = f.dir * 15;
        f.y = -10;
        f.vy = 0;
        if (k % 2) fx('dust', f.x - f.dir * 60, -30, { life: 18 });
        if (!f.did && touch(f, o, 84)) {
          f.did = hit(f, o, { dmg: 11, kb: 10, stun: 26, launch: 1 });
          if (f.did === 'block') {
            f.k = 33;
            f.vx = -f.dir * 6;
          }
        }
      } else f.vx *= 0.8;
    },
  },
  lloyd: {
    len: 42,
    run(f, o, k) {
      if (k === 14) {
        const n = 46,
          d = clamp(Math.abs(o.x - f.x), 120, 600);
        shot(f, 'weight', {
          y: f.y - 120,
          vx: (f.dir * (d - 50)) / n,
          vy: -13,
          g: 0.62,
          dmg: 12.5,
          kb: 7,
          stun: 28,
          launch: 1,
          r: 32,
          boom: 1,
          big: 1,
        });
        snd('throw');
      }
    },
  },
  fathom: {
    len: 74,
    run(f, o, k) {
      if (k === 8) {
        snd('splash');
        splash(f.x);
      }
      if (k > 8 && k <= 18) f.sub = (k - 8) / 10;
      if (k > 10 && k < 42) f.inv = 2;
      if (k > 16 && k < 36) f.x += clamp(o.x - f.x, -13, 13);
      if (k === 41) {
        snd('splash');
        splash(f.x);
        f.vy = -9;
        f.y = -1;
        f.did = 0;
      }
      if (k > 40) f.sub = Math.max(0, 1 - (k - 40) / 4);
      if (k > 41 && k < 52 && !f.did && Math.abs(o.x - f.x) < 82 && o.y > -190)
        f.did = hit(f, o, { dmg: 11.5, kb: 5, stun: 26, launch: 1, up: 3, dir: Math.sign(o.x - f.x) || f.dir });
    },
  },
  minou: {
    len: 42,
    run(f, o, k) {
      if (k === 9) snd('wind');
      if (k >= 9 && k < 30) {
        if (!(k % 2)) fx('gust', f.x + f.dir * rnd(50, 120), f.y - rnd(20, 120), { vx: f.dir * rnd(12, 18), life: 20 });
        for (const s of G.shots)
          if (s.own !== f && !s.g && (s.x - f.x) * f.dir > 0 && Math.abs(s.x - f.x) < 330) {
            s.own = f;
            s.to = o;
            s.vx = f.dir * Math.max(9, Math.abs(s.vx)) * 1.2;
            s.ax = 0;
            s.hits = Math.max(1, s.hits);
            s.cool = 0;
            say('Returned!', s.x, s.y - 40, { size: 26 });
          }
        const dx = (o.x - f.x) * f.dir;
        if (dx > 0 && dx < 340 && !o.inv && o.st !== 'down') {
          o.x += f.dir * 5.5;
          if (!f.did) f.did = hit(f, o, { dmg: 8.5, kb: 9, stun: 24 });
        }
      }
    },
  },
  wingman: {
    len: 80,
    run(f, o, k) {
      if (k === 7) {
        f.vy = -16;
        f.y = -1;
        f.vx = f.dir * 2;
        snd('jump');
      }
      if (k === 24) {
        const a = Math.abs(o.x - f.x);
        f.vx = f.dir * clamp(a / 13, 5, 20);
        f.vy = 13;
        f.dive = 1;
        snd('fall');
      }
      if (k > 24 && f.dive) {
        if (!f.did && touch(f, o, 60)) {
          f.did = hit(f, o, { dmg: 11, kb: 8, stun: 26, launch: 1 });
          if (f.did) {
            f.vy = -8;
            f.vx = -f.dir * 4;
            f.dive = 0;
          }
        }
        if (f.y >= 0) {
          f.dive = 0;
          f.vx = 0;
          dust(f.x);
          f.k = Math.max(f.k, 62);
        }
      }
      if (!f.dive && k > 30 && f.y >= 0) {
        f.vx = 0;
        f.k = Math.max(f.k, 62);
      }
    },
  },
  cuda: {
    len: 46,
    run(f, o, k) {
      if (k === 15) {
        shot(f, 'gpu', { vx: f.dir * 8.5, dmg: 11, kb: 9, stun: 26, launch: 1, r: 42, y: -60, big: 1 });
        snd('throw');
      }
    },
  },
};
// Super moves need a full token bar.
const SUP = {
  pinch: {
    len: 92,
    run(f, o, k) {
      f.think = k < 44 ? Math.min(1, k / 26) : 0;
      if (k === 30) f.aim = o.x;
      if (k > 10 && k < 30) f.aim = o.x;
      if (k === 44) {
        shot(f, 'claw', { x: f.aim, y: -720, vy: 34, r: 96, dmg: 31, kb: 6, stun: 40, launch: 1, big: 1, boom: 2 });
        snd('fall');
      }
    },
  },
  hexa: {
    len: 100,
    run(f, o, k) {
      if (k >= 12 && k < 84 && (k - 12) % 6 === 0) {
        const i = (k - 12) / 6;
        shot(f, 'word', {
          txt: [
            'Firstly',
            'delve',
            'into',
            'the',
            'rich',
            'tapestry',
            'of',
            'your',
            'very',
            'good',
            'point',
            'Sources',
          ][i],
          vx: f.dir * 12.5,
          y: -60 - (i % 3) * 20,
          dmg: 3.9,
          kb: 2.2,
          stun: 20,
          r: 24,
          big: 1,
          launch: i === 11,
        });
        snd('blip');
      }
    },
  },
  twins: {
    len: 70,
    run(f, o, k) {
      if (k === 12 || k === 26) {
        shot(f, 'star', {
          vx: f.dir * 15,
          ax: -f.dir * 0.27,
          y: k === 12 ? -58 : -92,
          dmg: 9.6,
          kb: 4,
          stun: 24,
          hits: 2,
          cd: 30,
          life: 112,
          r: 40,
          big: 1,
          col: k === 12 ? '#62adff' : '#ef86d8',
        });
        snd('throw');
      }
    },
  },
  orbit: {
    len: 84,
    run(f, o, k) {
      rain(f, o, 'rocket', 9, k, 8, 12, 95, 9.4, 36);
    },
  },
  lloyd: {
    len: 78,
    run(f, o, k) {
      if (k >= 12 && k < 68 && (k - 12) % 8 === 0) {
        shot(f, 'llama', {
          x: f.dir > 0 ? Math.max(-60, f.x - 380) : Math.min(W + 60, f.x + 380),
          y: -40,
          vx: f.dir * 14,
          dmg: 6.8,
          kb: 4,
          stun: 22,
          r: 40,
          big: 1,
          launch: k > 58,
        });
        snd('hoof');
      }
    },
  },
  fathom: {
    len: 72,
    run(f, o, k) {
      if (k === 18) {
        shot(f, 'wave', {
          x: f.x - f.dir * 130,
          y: -72,
          vx: f.dir * 10.5,
          dmg: 28,
          kb: 12,
          stun: 34,
          launch: 1,
          r: 74,
          big: 1,
        });
        snd('wave');
      }
    },
  },
  minou: {
    len: 60,
    run(f, o, k) {
      if (k === 14) {
        shot(f, 'tornado', {
          y: -70,
          vx: f.dir * 5.2,
          dmg: 4.6,
          kb: 2.5,
          stun: 20,
          hits: 9,
          cd: 9,
          r: 62,
          life: 190,
          big: 1,
          pull: 1,
        });
        snd('wind');
      }
    },
  },
  wingman: {
    len: 52,
    run(f, o, k) {
      if (k === 15) {
        shot(f, 'bsod', { vx: f.dir * 13, y: -66, dmg: 16, kb: 0, stun: 0, freeze: 105, r: 54, big: 1 });
        snd('error');
      }
    },
  },
  cuda: {
    len: 92,
    run(f, o, k) {
      rain(f, o, 'gpu', 8, k, 9, 12, 100, 10, 44);
    },
  },
};

const touch = (f, o, r) => Math.abs(o.x - f.x) < r && Math.abs(o.y - f.y) < 110;
const dust = x => {
  for (let i = 0; i < 6; i++) fx('dust', x + rnd(-30, 30), rnd(-8, 2), { vx: rnd(-2.4, 2.4), life: rnd(14, 26) });
};
const splash = x => {
  for (let i = 0; i < 16; i++) fx('drop', x + rnd(-30, 30), 0, { vx: rnd(-5, 5), vy: rnd(-13, -5), life: 40 });
};
const WORDS = ['Benchmarked!', 'Fine-tuned!', 'Overfitted!', 'Pruned!', 'Quantized!', 'Distilled!', 'Hallucinating!'];

function hit(f, o, h) {
  if (o.inv > 0 || o.st === 'down' || o.st === 'ko' || G.phase !== 'fight' || (o.st === 'launch' && o.juggle >= 3))
    return 0;
  const dir = h.dir || f.dir,
    hx = o.x - dir * 24,
    hy = o.y - 66;
  if (o.st === 'block' && o.dir === -dir) {
    o.hp = Math.max(1, o.hp - h.dmg * 0.12);
    o.guard -= h.dmg * 1.7;
    o.vx = dir * (3 + h.kb * 0.5);
    o.lock = 11;
    o.en = Math.min(100, o.en + h.dmg * 0.7);
    fx('ring', hx, hy, { life: 14 });
    snd('block');
    G.stop = Math.max(G.stop, 3);
    if (o.guard <= 0) {
      o.guard = 60;
      set(o, 'dizzy');
      o.stunT = 80;
      say('Jailbroken!', o.x, o.y - 170, { size: 46, col: '#ffcb2e' });
      snd('break');
      G.shake = 9;
    } else if (rnd() < 0.5) say('Refused', o.x, o.y - 158, { size: 28 });
    return 'block';
  }
  if (o.comboT <= 0) o.combo = 0;
  const dmg =
    (h.dmg * (o.ai && G.easyHelp ? 1.15 : 1) * (f.ai && G.easyHelp ? 0.75 : 1) * Math.max(0.35, 0.88 ** o.combo)) /
    o.d.tough;
  o.combo++;
  o.comboT = 40 + h.stun;
  o.hp -= dmg;
  f.en = Math.min(100, f.en + dmg * 1.25);
  o.en = Math.min(100, o.en + dmg * 0.85);
  o.guard = Math.min(60, o.guard + 4);
  const big = dmg > 7;
  G.stop = Math.max(G.stop, big ? 9 : 5);
  G.shake = Math.max(G.shake, big ? 10 : 3);
  snd(big ? 'heavy' : 'jab');
  fx('pow', hx, hy, { size: big ? 62 : 36, life: big ? 16 : 11, rot: rnd(3) });
  for (let i = 0; i < (big ? 9 : 4); i++)
    fx('bit', hx, hy, { vx: dir * rnd(-3, 9), vy: rnd(-9, 2), col: o.d.main, life: rnd(18, 34) });
  if (o.combo > 1) say(o.combo + ' hits', f.side ? 'R' : 'L', 0, { combo: 1, side: f.side, life: 60 });
  else if (big && rnd() < 0.55) say(pick(WORDS), o.x, o.y - 172, { size: 38, col: '#ffcb2e' });
  o.sub = 0;
  o.ext = 0;
  o.think = 0;
  o.dive = 0;
  o.lock = 0;
  if (o.hp <= 0) {
    o.hp = 0;
    o.dir = -dir;
    set(o, 'ko');
    o.vx = dir * 8;
    o.vy = -13;
    o.y = Math.min(o.y, -1);
    G.stop = 22;
    G.shake = 18;
    snd('ko');
    return 'hit';
  }
  if (h.freeze) {
    set(o, 'frozen');
    o.stunT = h.freeze;
    o.vx = 0;
    return 'hit';
  }
  if (h.launch || o.y < 0 || o.st === 'launch') {
    if (o.st === 'frozen' || o.st !== 'launch') o.juggle = 0;
    o.juggle++;
    o.dir = -dir;
    set(o, 'launch');
    o.vy = -(h.launch ? 9 : 6) - (h.up || 0);
    o.y = Math.min(o.y, -1);
    o.vx = dir * h.kb * 0.62;
  } else if (o.st === 'frozen' || o.st === 'dizzy') o.stunT -= 10;
  else {
    set(o, 'hurt');
    o.stunT = h.stun;
    o.vx = dir * h.kb;
  }
  return 'hit';
}

function begin(f, kind) {
  set(f, kind);
  f.did = 0;
  f.vx = 0;
  f.buf = {};
  if (kind === 'spec') {
    f.en -= COST;
    say(f.d.spec, f.x, f.y - 176, { size: 26 });
  }
  if (kind === 'sup') {
    f.en = 0;
    f.inv = 34;
    G.stop = 30;
    snd('super');
    if (!G.sim) G.on('super', f);
  }
}
function tryStart(f) {
  // the best move that was pressed and can be paid for
  const b = f.buf;
  if (b.sup > 0) {
    if (f.en >= 100) {
      begin(f, 'sup');
      return true;
    }
    b.sup = 0;
    if (!f.ai) {
      say('Tokens not full', f.x, f.y - 160, { size: 26 });
      snd('no');
    }
  }
  if (b.spec > 0) {
    if (f.en >= COST) {
      begin(f, 'spec');
      return true;
    }
    b.spec = 0;
    if (!f.ai) {
      say('Out of tokens', f.x, f.y - 160, { size: 26 });
      snd('no');
    }
  }
  if (b.heavy > 0) {
    begin(f, 'heavy');
    snd('swing');
    return true;
  }
  if (b.jab > 0) {
    begin(f, 'jab');
    snd('swish');
    return true;
  }
  return false;
}

function stepPet(f, o) {
  if (f.ai && G.phase === 'fight') think(f, o);
  const I = G.phase === 'fight' ? (f.ai ? f.ai.hold : f.hold) : {},
    d = f.d,
    px = f.x,
    live = G.phase === 'fight';
  for (const a in f.buf) f.buf[a]--;
  f.k++;
  if (f.inv > 0) f.inv--;
  if (f.comboT > 0) f.comboT--;
  if (f.lock > 0) f.lock--;
  if (f.st !== 'block') f.guard = Math.min(60, f.guard + 0.3);
  if (live) f.en = Math.min(100, f.en + 0.055);
  f.lag = f.lag > f.hp ? Math.max(f.hp, f.lag - 0.6) : f.hp;
  const land = f.y >= 0,
    mv = (I.r ? 1 : 0) - (I.l ? 1 : 0);
  if (['idle', 'walk', 'block', 'win'].includes(f.st) && land && f.st !== 'win' && !(f.lock > 0))
    f.dir = o.x >= f.x ? 1 : -1;

  switch (f.st) {
    case 'idle':
    case 'walk':
    case 'block':
      if (!live) {
        f.vx *= 0.7;
        if (f.st !== 'idle') set(f, 'idle');
        break;
      }
      if (f.lock > 0) {
        f.vx *= 0.84;
        break;
      }
      f.chain = 0;
      if (tryStart(f)) break;
      if (I.d) {
        f.vx *= 0.5;
        if (f.st !== 'block') set(f, 'block');
        break;
      }
      if (f.buf.u > 0) {
        set(f, 'air');
        f.buf.u = 0;
        f.vy = -d.jump;
        f.y = -1;
        f.vx = mv * d.spd * 1.25;
        snd('jump');
        dust(f.x);
        break;
      }
      if (f.buf.dash > 0) {
        f.buf.dash = 0;
        set(f, 'dash');
        f.vx = f.dashTo * 13;
        snd('swish');
        dust(f.x);
        break;
      }
      if (mv) {
        f.vx = mv * d.spd * (mv === f.dir ? 1 : 0.84);
        f.walk += (0.2 * mv * f.dir * d.spd) / 4;
        if (f.st !== 'walk') set(f, 'walk');
      } else {
        f.vx = 0;
        if (f.st !== 'idle') set(f, 'idle');
      }
      break;
    case 'dash':
      f.vx *= 0.92;
      if (f.k > 6 && tryStart(f)) break;
      if (f.k > 13) set(f, 'idle');
      break;
    case 'air':
      f.vx = clamp(f.vx + mv * 0.3, -d.spd * 1.35, d.spd * 1.35);
      if (live && (f.buf.jab > 0 || f.buf.heavy > 0)) {
        begin(f, 'airhit');
        f.vx = f.d.spd * mv;
        snd('swish');
      } else if (land && f.k > 2) {
        set(f, 'idle');
        dust(f.x);
      }
      break;
    case 'jab':
    case 'heavy':
    case 'airhit': {
      const m = MOVES[f.st];
      if (f.st !== 'airhit') f.vx = f.k < m.st ? f.dir * (f.st === 'heavy' ? 2.2 : 1.8) : f.vx * 0.7;
      if (f.k >= m.st && f.k < m.st + m.ac && !f.did) {
        const dx = (o.x - f.x) * f.dir;
        if (dx > -24 && dx < m.rx + d.reach && Math.abs(o.y - f.y) < (f.st === 'airhit' ? 128 : 105))
          f.did = hit(f, o, { ...m, dmg: m.dmg * d.pow, launch: m.launch });
      }
      if (f.did && f.k > m.st + 1 && f.k < m.st + m.ac + 9 && f.st !== 'airhit') {
        // a hit can flow into the next move
        const b = f.buf;
        if (f.st === 'jab' && b.jab > 0 && f.chain < 2) {
          const n = f.chain + 1;
          begin(f, 'jab');
          f.chain = n;
          snd('swish');
          break;
        }
        if ((f.st === 'jab' && b.heavy > 0) || (b.spec > 0 && f.en >= COST) || (b.sup > 0 && f.en >= 100)) {
          if (b.heavy > 0 && f.st === 'heavy') b.heavy = 0;
          if (tryStart(f)) break;
        }
      }
      if (f.st === 'airhit' ? land && f.k > 2 : f.k >= m.len) {
        if (f.st === 'airhit') dust(f.x);
        set(f, 'idle');
      }
      break;
    }
    case 'spec':
    case 'sup': {
      const m = (f.st === 'spec' ? SPEC : SUP)[f.id];
      m.run(f, o, f.k);
      if (f.k >= m.len && f.y >= 0) {
        f.ext = f.sub = f.think = f.dive = 0;
        set(f, 'idle');
        f.vx = 0;
      }
      break;
    }
    case 'hurt':
      f.vx *= 0.86;
      if (f.k >= f.stunT) set(f, 'idle');
      break;
    case 'frozen':
    case 'dizzy':
      f.vx *= 0.8;
      if (f.k >= f.stunT) {
        set(f, 'idle');
        f.inv = 10;
      }
      break;
    case 'launch':
      if (land && f.k > 2) {
        set(f, 'down');
        f.vx *= 0.4;
        dust(f.x);
        snd('thud');
        G.shake = Math.max(G.shake, 4);
      }
      break;
    case 'down':
      f.vx *= 0.8;
      if (f.k > 24) {
        set(f, 'idle');
        f.inv = 20;
        f.juggle = 0;
      }
      break;
    case 'ko':
      if (land && f.k > 2 && !f.did) {
        f.did = 1;
        f.vy = -5;
        f.y = -1;
        dust(f.x);
        snd('thud');
        G.shake = 8;
      } else if (land) f.vx *= 0.8;
      break;
    case 'win':
      f.vx = 0;
      break;
  }
  if (f.y < 0 || f.vy < 0) {
    f.vy += f.st === 'launch' ? 0.62 : 0.78;
    f.y += f.vy;
    if (f.y >= 0) {
      f.y = 0;
      f.vy = 0;
    }
  }
  f.x = clamp(f.x + f.vx, 54, W - 54);
  if (Math.abs(o.x - f.x) > FAR && Math.abs(o.x - f.x) > Math.abs(o.x - px)) f.x = px;
}

function stepShots() {
  for (const s of G.shots) {
    s.k++;
    s.vx += s.ax;
    s.vy += s.g;
    s.x += s.vx;
    s.y += s.vy;
    if (s.cool > 0) s.cool--;
    const o = s.to;
    if (s.hits > 0 && !s.cool && Math.abs(s.x - o.x) < s.r + 32 && s.y + s.r > o.y - 118 && s.y - s.r < o.y) {
      const r = hit(s.own, o, {
        ...s,
        dir: s.g || s.boom ? Math.sign(o.x - s.own.x) || 1 : Math.sign(s.vx) || s.own.dir,
      });
      if (r) {
        s.hits--;
        s.cool = s.cd;
        if (s.pull) {
          o.vx = s.vx * 0.8;
          if (o.st === 'launch') {
            o.vy = -5;
            o.juggle = 1;
          }
        }
        if (r === 'block' && !s.pull) s.hits = 0;
        if (!s.hits && !['banana', 'star', 'wave', 'claw', 'llama'].includes(s.kind)) s.dead = 1;
        if (s.boom && s.boom < 2) boom(s);
      }
    }
    if ((s.kind === 'banana' || s.kind === 'star') && s.k > 40 && Math.abs(s.x - s.own.x) < 40) {
      s.dead = 1;
      snd('blip');
    }
    if (s.vy > 0 && s.y > -Math.min(s.r, 60) && !s.dead) {
      if (s.boom === 2) {
        if (s.y >= -90) {
          s.y = -90;
          s.vy = 0;
          s.hits = 0;
          s.boom = 3;
          s.life = s.k + 26;
          G.shake = 18;
          snd('ko');
          dust(s.x - 50);
          dust(s.x + 50);
        }
      } else {
        s.dead = 1;
        boom(s);
      }
    }
    if (s.k > s.life || s.x < -260 || s.x > W + 260) s.dead = 1;
  }
  const L = G.shots; // two small shots cancel each other
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const a = L[i],
        b = L[j];
      if (
        !a.dead &&
        !b.dead &&
        a.own !== b.own &&
        !a.big &&
        !b.big &&
        Math.abs(a.x - b.x) < 44 &&
        Math.abs(a.y - b.y) < 54
      ) {
        a.dead = b.dead = 1;
        say('Merge conflict', a.x, a.y - 50, { size: 28 });
        fx('ring', a.x, a.y, { life: 14 });
        snd('block');
      }
    }
  G.shots = L.filter(s => !s.dead);
}
function boom(s) {
  fx('pow', s.x, Math.min(-20, s.y), { size: 58, life: 16, rot: rnd(3) });
  dust(s.x);
  snd('thud');
  G.shake = Math.max(G.shake, 5);
}

function stepItems() {
  if (--G.nextItem <= 0) {
    G.nextItem = rnd(620, 900);
    G.items.push({ kind: rnd() < 0.6 ? 'chip' : 'patch', x: rnd(200, W - 200), y: -620, k: 0 });
  }
  for (const i of G.items) {
    i.k++;
    if (i.y < -26) i.y = Math.min(-26, i.y + 3.4);
    for (const f of G.f)
      if (!i.dead && Math.abs(f.x - i.x) < 50 && Math.abs(f.y - 50 - i.y) < 80 && f.st !== 'ko' && f.st !== 'down') {
        i.dead = 1;
        snd('item');
        if (i.kind === 'chip') {
          f.en = Math.min(100, f.en + 40);
          say('Free GPU: +40 tokens', f.x, f.y - 170, { size: 28, col: '#ffcb2e' });
        } else {
          f.hp = Math.min(100, f.hp + 12);
          say('Hotfix: +12 health', f.x, f.y - 170, { size: 28, col: '#ffcb2e' });
        }
      }
    if (i.k > 760) i.dead = 1;
  }
  G.items = G.items.filter(i => !i.dead);
}

function startRound() {
  const [a, b] = G.f;
  for (const f of G.f)
    Object.assign(f, {
      ...pet(f.id, f.side),
      ai: f.ai,
      marks: f.marks,
      hold: f.hold,
      en: G.round > 1 ? Math.max(20, f.en * 0.5) : 20,
    });
  if (a.ai) a.ai.w = 20;
  if (b.ai) b.ai.w = 20;
  G.shots = [];
  G.items = [];
  G.time = ROUND_SECS;
  G.phase = 'intro';
  G.pk = 0;
  G.stop = 0;
  G.nextItem = rnd(420, 700);
  G.last = 0;
  G.on('round');
}
function step() {
  G.t++;
  if (G.shake > 0) G.shake *= 0.86;
  for (const e of G.fx) e.k++;
  G.fx = G.fx.filter(e => e.k < e.life);
  if (G.stop > 0) {
    G.stop--;
    return;
  }
  const [a, b] = G.f;
  G.pk++;
  if (G.phase === 'ko' && G.pk < 60 && G.pk % 3) return; // slow motion
  if (G.phase === 'intro' && G.pk > 88) {
    G.phase = 'fight';
    G.pk = 0;
    G.on('fight');
  }
  if (G.t & 1) {
    stepPet(a, b);
    stepPet(b, a);
  } else {
    stepPet(b, a);
    stepPet(a, b);
  }
  const gap = Math.abs(a.x - b.x);
  if (gap < 72 && a.y > -70 && b.y > -70 && !a.sub && !b.sub && a.st !== 'ko' && b.st !== 'ko') {
    const s = (a.x <= b.x ? 1 : -1) * (72 - gap) * 0.25;
    a.x = clamp(a.x - s, 54, W - 54);
    b.x = clamp(b.x + s, 54, W - 54);
  }
  stepShots();
  if (G.phase === 'fight') {
    stepItems();
    G.time -= 1 / 60;
    if (G.time < 10 && Math.ceil(G.time) !== G.last) {
      G.last = Math.ceil(G.time);
      if (G.last > 0) snd('tick');
    }
    if (a.hp <= 0 || b.hp <= 0) endRound(a.hp <= 0 && b.hp <= 0 ? null : a.hp > 0 ? a : b, 'ko');
    else if (G.time <= 0) {
      G.time = 0;
      endRound(Math.abs(a.hp - b.hp) < 0.5 ? null : a.hp > b.hp ? a : b, 'time');
    }
  } else if (G.phase === 'ko') {
    const w = G.winner;
    if (G.pk > 70 && w && w.y >= 0 && w.st !== 'win' && ['idle', 'walk', 'block'].includes(w.st)) set(w, 'win');
    if (G.pk > 190) {
      if (w && w.marks >= 2) {
        G.phase = 'end';
        G.on('end', w);
      } else {
        G.round += w ? 1 : 0;
        startRound();
      }
    }
  }
}
function endRound(w, why) {
  G.phase = 'ko';
  G.pk = why === 'time' ? 60 : 0;
  G.winner = w;
  if (w) w.marks++;
  for (const f of G.f) {
    f.buf = {};
  }
  G.on('over', { w, why });
}

// ---------- the computer player ----------
const RANGE = {
  pinch: [70, 400],
  hexa: [190, 640],
  twins: [130, 480],
  orbit: [120, 420],
  lloyd: [170, 600],
  fathom: [110, 640],
  minou: [60, 320],
  wingman: [120, 440],
  cuda: [150, 640],
};
const LV = [
  { gap: 30, guard: 0.16, hit: 0.45, chain: 0.25, sup: 0.25 },
  { gap: 15, guard: 0.45, hit: 0.78, chain: 0.62, sup: 0.6 },
  { gap: 7, guard: 0.74, hit: 0.93, chain: 0.92, sup: 0.95 },
];
function think(f, o) {
  const a = f.ai,
    L = LV[a.lv],
    dx = Math.abs(o.x - f.x),
    to = o.x > f.x ? 'r' : 'l',
    back = to === 'r' ? 'l' : 'r';
  a.w--;
  const m = MOVES[o.st],
    near = m && o.k < m.st + m.ac && dx < m.rx + 50,
    inc = G.shots.some(
      s =>
        s.own !== f &&
        s.hits > 0 &&
        Math.abs(s.x - f.x) < 60 + Math.abs(s.vx) * 13 &&
        (s.vx * (f.x - s.x) > 0 || s.vy > 0),
    ),
    rush = (o.st === 'spec' || o.st === 'sup') && dx < 260 && o.k < 30;
  if (near || inc || rush) {
    if (!a.seen) {
      a.seen = 1;
      if (rnd() < L.guard) {
        if (inc && !near && rnd() < 0.3 && f.y >= 0) {
          a.hold = { [to]: 1 };
          press(f, 'u');
          a.w = 24;
        } else {
          a.hold = { d: 1 };
          a.w = inc ? 26 : 18;
        }
        return;
      }
    }
  } else a.seen = 0;
  if (f.did === 'hit' && !a.chained && (f.st === 'jab' || f.st === 'heavy')) {
    a.chained = 1;
    if (rnd() < L.chain)
      press(
        f,
        f.en >= 100 && rnd() < L.sup
          ? 'sup'
          : f.st === 'heavy'
            ? a.save
              ? 'jab'
              : 'spec'
            : f.chain < 2 && rnd() < 0.7
              ? 'jab'
              : 'heavy',
      );
  }
  if (f.k < 2 || f.did !== 'hit') a.chained = 0;
  if (a.w > 0) return;
  a.w = L.gap * rnd(0.7, 1.6);
  a.hold = {};
  if (o.st === 'ko' || G.phase !== 'fight') return;
  const R = RANGE[f.id],
    inR = dx > R[0] && dx < R[1],
    open = o.st !== 'down' && o.inv <= 0;
  if (f.en >= 100 && open && dx > 90 && dx < 480 && rnd() < L.sup * 0.6) {
    a.save = 0;
    return press(f, 'sup');
  }
  const it = G.items.find(i => i.y > -200 && Math.abs(i.x - f.x) < 260);
  if (it && dx > 150 && rnd() < 0.6) {
    a.hold = { [it.x > f.x ? 'r' : 'l']: 1 };
    a.w = 12;
    return;
  }
  if (f.en >= COST + (a.lv ? 0 : 20) && inR && open && rnd() < L.hit * (o.st === 'frozen' ? 0 : 0.42)) {
    if (a.save) {
      if (f.en < 60 && rnd() < 0.06) a.save = 0;
    } else {
      a.save = rnd() < 0.5;
      return press(f, 'spec');
    }
  }
  if (dx < 112 + f.d.reach) {
    const r = rnd();
    if (!open) {
      a.hold = r < 0.5 ? { [back]: 1 } : {};
      return;
    }
    if (r < L.hit * 0.5) press(f, 'jab');
    else if (r < L.hit * 0.78) press(f, 'heavy');
    else if (r < 0.86) {
      a.hold = { d: 1 };
      a.w += 10;
    } else {
      a.hold = { [back]: 1 };
      a.w += 8;
    }
    return;
  }
  const r = rnd();
  if (dx < 270 && r < 0.16 && f.y >= 0) {
    a.hold = { [to]: 1 };
    press(f, 'u');
    a.airAt = 1;
    a.w = 16;
  } else if (f.y < 0 && dx < 140) press(f, 'heavy');
  else if (dx > 220 && r > 0.9) {
    f.dashTo = to === 'r' ? 1 : -1;
    press(f, 'dash');
  } else if (r < 0.14 + (a.lv ? 0 : 0.2)) a.hold = { [back]: 1 };
  else {
    a.hold = { [to]: 1 };
    a.w = Math.min(a.w + 5, 18);
  }
  if (a.airAt && f.y < 0 && dx < 150) {
    press(f, 'heavy');
    a.airAt = 0;
  }
}

// Runs n full matches without a screen. Returns how many the first pet won.
function sim(A, B, n = 20, lv = 2) {
  const keep = { ...G };
  let win = 0,
    secs = 0,
    rounds = 0;
  for (let i = 0; i < n; i++) {
    Object.assign(G, {
      sim: true,
      t: i,
      on() {},
      fx: [],
      round: 1,
      easyHelp: false,
      f: [pet(A, 0, lv), pet(B, 1, lv)],
    });
    startRound();
    for (let s = 0; s < 60000 && G.phase !== 'end'; s++) {
      const p = G.phase;
      step();
      if (p === 'fight' && G.phase === 'ko') {
        rounds++;
        secs += ROUND_SECS - G.time;
      }
    }
    if (G.winner === G.f[0]) win++;
  }
  Object.assign(G, keep);
  return { win, n, avgRound: +(secs / rounds).toFixed(1) };
}
