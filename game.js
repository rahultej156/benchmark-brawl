// Screens, controls, camera and drawing. The fight rules are in rules.js.
{
  const $ = id => document.getElementById(id),
    qa = (s, r = document) => [...r.querySelectorAll(s)];
  const cv = $('cv'),
    ctx = cv.getContext('2d'),
    calm = matchMedia('(prefers-reduced-motion:reduce)');
  const KEY = 'benchmark-brawl';
  const LEVELS = ['Easy', 'Normal', 'Hard'],
    MODES = { one: '1 player', two: '2 players', cup: 'Tournament', watch: 'Watch' };
  const cfg = { sel: ['pinch', 'hexa'], mode: 'one', lv: 0, stage: 'park', mute: false, cup: null, won: {} };
  let screen = 'home',
    slot = 0,
    paused = false,
    vw = 0,
    vh = 0,
    dpr = 1,
    touch = matchMedia('(pointer:coarse)').matches,
    menuT = 0,
    tags = {};
  const cam = { x: W / 2, s: 1, gy: 400, scroll: 0 },
    bg = { key: '' };

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(cfg));
    } catch {}
  };
  function load(d) {
    if (!d)
      try {
        d = JSON.parse(localStorage.getItem(KEY));
      } catch {}
    if (!d) return;
    if (Array.isArray(d.sel) && d.sel.every(i => PETS[i])) cfg.sel = d.sel;
    if (MODES[d.mode]) cfg.mode = d.mode;
    if (LEVELS[d.lv]) cfg.lv = d.lv;
    if (STAGES[d.stage]) cfg.stage = d.stage;
    cfg.mute = !!d.mute;
    for (const id in d.won || {}) if (PETS[id]) cfg.won[id] = 1;
    if (d.cup && PETS[d.cup.me] && Array.isArray(d.cup.list) && d.cup.list.every(i => PETS[i])) cfg.cup = d.cup;
  }

  // ---------- poses ----------
  const still = { t: 0, walk: 0, arm: 0, leg: 0, eye: 'ok', blink: false, guard: 0, go: 0 };
  function curve(k, m) {
    if (k < m.st) return -0.35 * Math.sin(((k / m.st) * Math.PI) / 2);
    if (k < m.st + m.ac) return Math.min(1, 0.55 + (k - m.st) * 0.3);
    const r = 1 - (k - m.st - m.ac) / m.rc;
    return Math.max(0.001, r * r);
  }
  function pose(f, t) {
    const p = {
        ...still,
        t: t + f.side * 53,
        walk: f.walk,
        rot: 0,
        sx: 1,
        sy: 1,
        dx: 0,
        dy: 0,
        blink: (t + f.side * 97) % 230 < 7,
      },
      k = f.k,
      m = MOVES[f.st];
    switch (f.st) {
      case 'walk':
        p.go = 1;
        break;
      case 'dash':
        p.go = 1;
        p.rot = 0.2 * f.dashTo * f.dir;
        p.eye = 'mad';
        break;
      case 'block':
        p.guard = Math.min(1, k / 4);
        p.sy = 0.95;
        p.sx = 1.03;
        p.eye = 'mad';
        break;
      case 'air':
        p.go = 0.7;
        p.walk = k * 0.16;
        p.sy = f.vy < -6 ? 1.07 : 1;
        p.sx = f.vy < -6 ? 0.95 : 1;
        break;
      case 'jab':
        p.arm = curve(k, m);
        p.eye = 'mad';
        p.rot = pos(p.arm) * 0.06;
        break;
      case 'airhit':
        p.arm = curve(k, m);
        p.eye = 'mad';
        p.rot = 0.3;
        break;
      case 'heavy':
        p.leg = curve(k, m) || 0.001;
        p.eye = 'mad';
        p.rot = p.leg > 0 ? 0.1 * p.leg : p.leg * 0.4;
        break;
      case 'hurt':
        p.eye = 'hurt';
        p.rot = -0.24 * Math.max(0, 1 - k / f.stunT);
        p.dx = G.stop ? rnd(-4, 4) : 0;
        break;
      case 'frozen':
        p.eye = 'hurt';
        p.t = 0;
        break;
      case 'dizzy':
        p.eye = 'ko';
        p.rot = Math.sin(k * 0.16) * 0.14;
        break;
      case 'launch':
        p.eye = 'hurt';
        p.rot = -Math.min(Math.PI / 2, k * 0.09);
        p.go = 1;
        p.walk = k * 0.3;
        break;
      case 'down':
        p.eye = 'hurt';
        p.rot = (-Math.PI / 2) * (k > 18 ? 1 - (k - 18) / 8 : 1);
        break;
      case 'ko':
        p.eye = 'ko';
        p.rot = -Math.min(Math.PI / 2, k * 0.07);
        break;
      case 'win':
        p.eye = 'win';
        p.dy = calm.matches ? 0 : -Math.abs(Math.sin(k * 0.11)) * 26;
        p.sy = 1 + Math.sin(k * 0.22) * 0.04;
        p.guard = 0.5 + 0.5 * Math.sin(k * 0.22);
        break;
      case 'spec':
      case 'sup': {
        p.eye = 'mad';
        const id = f.id;
        if (f.st === 'spec' && id === 'fathom') {
          p.go = 1;
          p.sy = 1 + Math.min(0.2, f.sub * 0.2);
        } else if (f.st === 'spec' && id === 'wingman') {
          p.rot = k < 24 ? -0.5 : f.dive ? 0.75 : 0;
          p.arm = f.dive ? 0.8 : 0;
          p.go = f.y < 0 ? 1 : 0;
          p.walk = k * 0.5;
        } else if (f.st === 'spec' && id === 'orbit') {
          p.arm = k > 9 && k < 34 ? 0.8 : k < 10 ? -0.35 : 0.001;
          p.rot = k > 9 && k < 34 ? 0.25 : 0;
        } else if (f.st === 'sup' && id === 'pinch' && k < 44) {
          p.eye = 'ok';
          p.guard = 0.4;
        } else p.arm = k < 10 ? (-0.35 * k) / 10 : Math.max(0.001, 1 - pos(k - 24) / 24);
        break;
      }
    }
    if (f.st === 'idle' && G.phase !== 'menu' && f.hp < 30) p.eye = 'mad';
    p.dy +=
      Math.sin(Math.abs(p.rot) > 1.6 ? 1.57 : Math.abs(p.rot)) * (['launch', 'down', 'ko'].includes(f.st) ? 22 : 0);
    return p;
  }
  function drawPet(c, f, t) {
    const p = pose(f, t),
      z = f.d.boss ? 1.14 : 1.06;
    lightX = f.dir > 0 ? -6 : 6;
    c.save();
    if (f.sub > 0) {
      c.beginPath();
      c.rect(f.x - 200, -700, 400, 706);
      c.clip();
    }
    c.translate(f.x + p.dx, f.y + p.dy + f.sub * 210);
    c.scale(f.dir * z, z);
    if (f.id === 'orbit' && f.st === 'spec' && f.k > 9 && f.k < 34) {
      c.save();
      c.translate(2, -4);
      c.scale(1.7, 1.5);
      rocket(c, t);
      c.restore();
    }
    c.translate(0, -60);
    c.rotate(p.rot);
    c.translate(0, 60);
    c.scale(p.sx, p.sy);
    draw[f.id](c, p);
    c.restore();
    lightX = -6;
    extras(c, f, t);
  }
  function extras(c, f, t) {
    if (f.ext > 1) {
      // the long scroll
      const x0 = f.x + f.dir * 48,
        x1 = x0 + f.dir * f.ext,
        L = '#551a0e';
      c.fillStyle = '#fffdf4';
      c.strokeStyle = L;
      c.lineWidth = 4;
      const q = rr(Math.min(x0, x1), -72, Math.abs(x1 - x0), 46, 3);
      c.fill(q);
      c.stroke(q);
      c.fillStyle = '#d7a48c';
      for (let i = 14; i < f.ext - 12; i += 58)
        for (let j = 0; j < 3; j++)
          c.fillRect(
            Math.min(x0 + f.dir * i, x0 + f.dir * (i + (j === 2 ? 26 : 44))),
            -62 + j * 12,
            j === 2 ? 26 : 44,
            5,
          );
      part(c, rr(x1 - 11, -80, 22, 62, 11), '#fffdf4', '#e8cfc0', L);
    }
    if (f.think > 0) {
      const s = f.think,
        y = f.y - 200;
      c.fillStyle = '#fff';
      c.strokeStyle = '#0d2c36';
      c.lineWidth = 5;
      for (const [a, b, r] of [
        [22, 58, 7],
        [32, 40, 11],
      ]) {
        c.fill(ov(f.x + a, y + b, r));
        c.stroke(ov(f.x + a, y + b, r));
      }
      c.save();
      c.translate(f.x + 50, y - 10);
      c.scale(s, s);
      const q = new Path2D();
      for (const [a, b, r] of [
        [-52, 4, 30],
        [-18, -20, 36],
        [28, -20, 36],
        [58, 6, 28],
        [4, 14, 40],
      ]) {
        q.moveTo(a + r, b);
        q.arc(a, b, r, 0, TAU);
      }
      c.lineWidth = 10;
      c.stroke(q);
      c.fill(q);
      c.fillStyle = '#0d2c36';
      c.font = '30px "Bagel Fat One",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Hmm' + '.'.repeat(1 + ((t >> 3) % 3)), 2, 0);
      c.restore();
      if (f.aim) {
        c.fillStyle = 'rgba(13,44,54,.35)';
        c.fill(ov(f.aim, 2, 96 * s, 13 * s));
      }
    }
    if (f.st === 'frozen') {
      c.save();
      c.globalAlpha = 0.84;
      bsod(c, f.x - 74, f.y - 150, 148, 150);
      c.restore();
    }
    if (f.st === 'dizzy')
      for (let i = 0; i < 3; i++)
        star4(
          c,
          f.x + Math.cos(t * 0.1 + i * 2.1) * 48,
          f.y - 158 + Math.sin(t * 0.1 + i * 2.1) * 12,
          13,
          '#ffcb2e',
          '#0d2c36',
          t * 0.05,
          2.5,
        );
    if (f.st === 'block') {
      c.strokeStyle = `rgba(255,255,255,${0.3 + (0.6 * f.guard) / 60})`;
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(f.x + f.dir * 4, f.y - 70, 84, f.dir > 0 ? -1 : Math.PI - 1, f.dir > 0 ? 1 : Math.PI + 1);
      c.stroke();
    }
  }

  // ---------- drawing ----------
  function layer(k, w, fn) {
    const c = document.createElement('canvas'),
      q = Math.min(dpr, 1.5);
    c.width = Math.ceil(w * q);
    c.height = Math.ceil(vh * q);
    const x = c.getContext('2d');
    x.scale(q, q);
    fn(x, w, vh, cam.gy);
    bg[k] = { c, w };
  }
  function buildBg() {
    const key = [cfg.stage, vw, vh, Math.round(cam.gy), dpr, fontsOk].join();
    if (key === bg.key) return;
    bg.key = key;
    const S = STAGES[cfg.stage];
    layer('far', vw * 1.08, S.far);
    layer('mid', vw * 1.3, S.mid);
  }
  let fontsOk = 0;
  const STAR =
    '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7.1.8-5.3 4.8 1.5 7L12 17.6 5.7 21.2l1.5-7L1.9 9.4 9 8.6z"/></svg>';

  const air = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.6, 1.3), r: rnd(6) }));
  function weather(c) {
    if (calm.matches) return;
    const S = STAGES[cfg.stage];
    c.save();
    if (S.rain) {
      c.strokeStyle = 'rgba(255,255,255,.34)';
      c.lineWidth = 2;
      c.beginPath();
      for (const a of air)
        for (const o of [0, 0.5]) {
          const y = ((a.y + o + menuT * 0.022 * a.s) % 1) * vh,
            x = ((a.x + o * 0.7 + 2 - menuT * 0.002) % 1) * vw;
          c.moveTo(x, y);
          c.lineTo(x - 5, y + 24 * a.s);
        }
      c.stroke();
    } else if (S.leaf)
      for (const a of air.slice(0, 15)) {
        const y = ((a.y + menuT * 0.0011 * a.s) % 1) * (vh + 40) - 20,
          x = ((a.x + menuT * 0.0007 * a.s) % 1) * (vw + 60) - 30 + Math.sin(menuT * 0.02 + a.r) * 22;
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(menuT * 0.025 + a.r) * 1.1 + a.r);
        c.scale(a.s, a.s);
        c.fillStyle = a.s > 1 ? '#ffd34a' : '#f0a514';
        c.fill(sv('M0,10 C-3,2 -14,2 -13,-7 C-8,-12 -3,-11 0,-6 C3,-11 8,-12 13,-7 C14,2 3,2 0,10Z'));
        c.restore();
      }
    c.restore();
  }
  function drawFx(c, e) {
    const q = e.k / e.life;
    switch (e.type) {
      case 'pow': {
        const r = e.size * (0.6 + 0.5 * Math.min(1, e.k / 4)) * (1 - pos(q - 0.5));
        c.save();
        c.translate(e.x, e.y);
        c.rotate(e.rot);
        for (const [s, col] of [
          [1, '#0d2c36'],
          [0.86, '#ffcb2e'],
          [0.52, '#fff'],
        ]) {
          c.fillStyle = col;
          c.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = (i * TAU) / 16,
              d = r * s * (i % 2 ? 0.52 : 1);
            c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
          }
          c.fill();
        }
        c.restore();
        break;
      }
      case 'bit':
        c.fillStyle = e.col;
        c.save();
        c.translate(e.x + e.vx * e.k, e.y + e.vy * e.k + 0.3 * e.k * e.k);
        c.rotate(e.k * 0.3);
        c.fillRect(-6, -4, 12 * (1 - q * 0.6), 8 * (1 - q * 0.6));
        c.restore();
        break;
      case 'dust':
        c.fillStyle = `rgba(255,255,255,${0.7 * (1 - q)})`;
        c.fill(ov(e.x + (e.vx || 0) * e.k, e.y - e.k * 0.7, 7 + q * 13));
        break;
      case 'drop':
        c.fillStyle = '#7fe0ff';
        c.fill(ov(e.x + e.vx * e.k, Math.min(0, e.y + e.vy * e.k + 0.35 * e.k * e.k), 7 * (1 - q * 0.5)));
        break;
      case 'ring':
        c.strokeStyle = `rgba(255,255,255,${1 - q})`;
        c.lineWidth = 7 * (1 - q) + 1;
        c.stroke(ov(e.x, e.y, 16 + q * 44));
        break;
      case 'gust':
        c.strokeStyle = `rgba(255,255,255,${0.95 * (1 - q)})`;
        c.lineWidth = 5;
        c.lineCap = 'round';
        {
          const x = e.x + e.vx * e.k,
            d = Math.sign(e.vx);
          c.beginPath();
          c.moveTo(x, e.y);
          c.quadraticCurveTo(x + d * 34, e.y - 12, x + d * 58, e.y);
          c.quadraticCurveTo(x + d * 72, e.y + 12, x + d * 60, e.y + 14);
          c.stroke();
        }
        break;
    }
  }
  function label(c, txt, x, y, size, col, a = 1) {
    c.globalAlpha = a;
    c.font = `${size}px "Bagel Fat One",sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#0d2c36';
    c.lineWidth = size * 0.28;
    c.strokeText(txt, x, y);
    c.fillStyle = col;
    c.fillText(txt, x, y);
    c.globalAlpha = 1;
  }

  function render() {
    const c = ctx,
      t = menuT,
      S = STAGES[cfg.stage];
    buildBg();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (cam.scroll) c.translate(0, -cam.scroll);
    const k = clamp((cam.x - 200) / (W - 400), 0, 1);
    for (const n of ['far', 'mid']) {
      const l = bg[n];
      c.drawImage(l.c, -(l.w - vw) * k, 0, l.w, vh);
    }
    c.save();
    if (G.shake > 0.5 && !calm.matches) c.translate(rnd(-1, 1) * G.shake * 0.7, rnd(-1, 1) * G.shake * 0.7);
    c.translate(vw / 2 - cam.x * cam.s, cam.gy);
    c.scale(cam.s, cam.s);
    S.bench(c, W, t);
    for (const f of G.f)
      if (!f.sub) {
        c.fillStyle = 'rgba(20,10,20,.3)';
        c.fill(ov(f.x, 3, 54 * clamp(1 + f.y / 420, 0.35, 1), 9));
      }
    for (const s of G.shots)
      if (s.vy > 6 && s.big) {
        c.fillStyle = 'rgba(20,10,20,.34)';
        c.fill(ov(s.x, 3, s.r * clamp(1 + s.y / 800, 0.3, 1), 8));
      }
    for (const i of G.items) {
      const y = i.y + (i.y >= -26 ? Math.sin(t * 0.1) * 4 - 4 : 0);
      if (i.k > 640 && i.k % 12 < 5) continue;
      if (i.y < -26) {
        c.strokeStyle = '#0d2c36';
        c.lineWidth = 2.5;
        c.beginPath();
        for (const a of [-38, 0, 38]) {
          c.moveTo(i.x, y - 16);
          c.lineTo(i.x + a, y - 70);
        }
        c.stroke();
        part(
          c,
          new Path2D(
            `M${i.x - 46},${y - 66} C${i.x - 44},${y - 124} ${i.x + 44},${y - 124} ${i.x + 46},${y - 66} Q${i.x},${y - 82} ${i.x - 46},${y - 66}Z`,
          ),
          '#fff',
          '#c9d8de',
          '#0d2c36',
        );
      }
      if (i.kind === 'chip') gpu(c, i.x, y, 0.52, t);
      else {
        c.save();
        c.translate(i.x, y);
        c.rotate(-0.5);
        part(c, rr(-32, -12, 64, 24, 12), '#ffcf9f', '#e8a56c', '#0d2c36');
        c.fillStyle = '#fff';
        c.fill(rr(-11, -9, 22, 18, 3));
        c.restore();
      }
    }
    const [a, b] = G.f;
    if (a) {
      const front = ['jab', 'heavy', 'airhit', 'spec'].includes(a.st) ? a : b;
      drawPet(c, front === a ? b : a, t);
      drawPet(c, front, t);
    }
    for (const s of G.shots) {
      if (s.boom === 3) c.globalAlpha = clamp((s.life - s.k) / 14, 0, 1);
      c.save();
      c.translate(s.x, s.y);
      things[s.kind](c, s);
      c.restore();
      c.globalAlpha = 1;
    }
    for (const e of G.fx) if (e.type !== 'say') drawFx(c, e);
    for (const e of G.fx)
      if (e.type === 'say' && !e.combo) {
        const q = Math.min(1, e.k / 6),
          half = e.txt.length * e.size * 0.27,
          lim = vw / 2 / cam.s - 14;
        label(
          c,
          e.txt,
          clamp(e.x, cam.x - lim + half, cam.x + lim - half),
          e.y - e.k * 0.55,
          e.size * (1.35 - 0.35 * q),
          e.col,
          clamp((e.life - e.k) / 14, 0, 1),
        );
      }
    c.restore();
    weather(c);
    for (const s of [0, 1]) {
      const e = G.fx.filter(e => e.combo && e.side === s).pop();
      if (e) {
        const z = clamp(vw * 0.045, 24, 46);
        label(
          c,
          e.txt,
          s ? vw - z * 2.2 : z * 2.2,
          128 + z,
          z * (e.k < 5 ? 1.25 : 1),
          s ? '#8fe6ef' : '#ffcb2e',
          clamp((e.life - e.k) / 12, 0, 1),
        );
      }
    }
  }

  // ---------- camera ----------
  function aim(snap) {
    if (screen === 'home') {
      const top = $('panel').offsetTop,
        head = $('home').firstElementChild.offsetHeight,
        s = clamp(Math.min((top - head) / 268, vw / 560), 0.4, 1.75);
      cam.scroll = $('home').scrollTop;
      cam.x = W / 2;
      cam.s = s;
      cam.gy = top - 73 * s;
      return;
    }
    cam.scroll = 0;
    const low = touch && !$('pad').hidden && vh > vw * 0.8 ? $('pad').offsetTop : vh,
      [a, b] = G.f,
      gy = low - clamp(vh * 0.13, 40, 118),
      gap = Math.abs(a.x - b.x),
      s0 = (gy - (vh < 480 ? 40 : 70)) / 330,
      s = clamp(Math.min(s0, vw / (gap + 250)), 0.3, 2),
      half = vw / 2 / s;
    const x = half > W / 2 + 70 ? W / 2 : clamp((a.x + b.x) / 2, half - 70, W + 70 - half),
      e = snap || calm.matches ? 1 : 0.11;
    cam.gy = gy;
    cam.s += (s - cam.s) * e;
    cam.x += (x - cam.x) * e;
  }
  function resize() {
    const r = $('app').getBoundingClientRect();
    vw = Math.max(1, r.width);
    vh = Math.max(1, r.height);
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);
    aim(true);
  }

  // ---------- main loop ----------
  let last = 0,
    acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(80, now - last || 16);
    last = now;
    if (document.hidden) return;
    acc += dt;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      if (paused) continue;
      menuT++;
      if (screen === 'home')
        for (const f of G.f) {
          f.k++;
          if (f.st === 'win' && f.k > 57) {
            f.st = 'idle';
            f.k = 0;
          }
        }
      else {
        const ended = G.phase === 'end';
        if (ended) {
          G.t++;
          G.f.forEach(f => f.k++);
          G.fx = [];
        } else step();
      }
    }
    aim();
    render();
    if (screen === 'fight') hud();
  }
  const H = qa('.side').map(e => ({
    nm: e.querySelector('.nm span'),
    marks: qa('.marks i', e),
    now: e.querySelector('.now'),
    lag: e.querySelector('.lag'),
    en: e.querySelector('.en'),
    enI: e.querySelector('.en i'),
  }));
  let clockV = '';
  function hud() {
    G.f.forEach((f, i) => {
      const h = H[i];
      h.now.style.transform = `scaleX(${f.hp / 100})`;
      h.lag.style.transform = `scaleX(${f.lag / 100})`;
      h.enI.style.transform = `scaleX(${f.en / 100})`;
      h.now.classList.toggle('low', f.hp < 30);
      h.en.classList.toggle('full', f.en >= 100);
      h.marks.forEach((m, j) => m.classList.toggle('on', f.marks > j));
    });
    const v = String(Math.ceil(G.time));
    if (v !== clockV) {
      $('clock').textContent = clockV = v;
      $('clock').classList.toggle('low', G.time <= 10);
    }
  }
  let banT = 0;
  function banner(txt, sub, ms) {
    const b = $('banner');
    b.textContent = txt;
    if (sub) {
      const s = document.createElement('small');
      s.textContent = sub;
      b.append(s);
    }
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
    clearTimeout(banT);
    if (ms) banT = setTimeout(() => (b.textContent = ''), ms);
  }

  // ---------- choose screen ----------
  function portrait(c, id, size, eyeKind) {
    const x = c.getContext('2d'),
      d = PETS[id],
      k = size / 92;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, size, size);
    x.fillStyle = d.col;
    x.fillRect(0, 0, size, size);
    x.translate(size / 2, size / 2);
    x.scale(d.face[2] * k * 1.02, d.face[2] * k * 1.02);
    x.translate(-d.face[0], -d.face[1]);
    lightX = -6;
    draw[id](x, { ...still, eye: eyeKind || 'ok', t: 10, guard: eyeKind === 'win' ? 0.6 : 0 });
  }
  const cupList = me => {
    const l = ROSTER.filter(i => i !== me).sort(() => Math.random() - 0.5);
    return me === 'cuda' ? l : [...l, 'cuda'];
  };
  function cupNow() {
    if (cfg.mode !== 'cup') return null;
    if (!cfg.cup || cfg.cup.me !== cfg.sel[0]) cfg.cup = { me: cfg.sel[0], list: cupList(cfg.sel[0]), i: 0 };
    return cfg.cup;
  }
  const rivalId = () => {
    const c = cupNow();
    return c ? c.list[c.i] : cfg.sel[1];
  };
  function place() {
    const ids = [cfg.sel[0], rivalId()],
      old = G.f;
    G.phase = 'menu';
    G.shots = [];
    G.items = [];
    G.fx = [];
    G.stop = 0;
    G.shake = 0;
    G.f = ids.map((id, s) => {
      const same = old[s] && old[s].id === id && screen === 'home' && old[s].menu;
      if (same) return old[s];
      const f = pet(id, s, null);
      f.x = W / 2 + (s ? 128 : -128);
      f.menu = 1;
      f.st = 'win';
      return f;
    });
  }
  function slotHtml(i) {
    const id = i ? rivalId() : cfg.sel[0],
      d = PETS[id],
      c = cupNow(),
      who = i
        ? c
          ? `Rival ${c.i + 1} of ${c.list.length}`
          : cfg.mode === 'two'
            ? 'Player 2'
            : cfg.mode === 'watch'
              ? 'Computer 2'
              : 'Rival'
        : cfg.mode === 'two'
          ? 'Player 1'
          : cfg.mode === 'watch'
            ? 'Computer 1'
            : 'You',
      bar = (n, v, a, b) => `${n}<i style="--v:${Math.round(25 + (75 * (v - a)) / (b - a))}%"></i>`;
    return `<span class="who">${who}</span><b>${d.name}</b><span>${d.model}${d.model === d.lab ? '' : ', ' + d.lab}</span><span class="stats">${bar('Speed', d.spd, 3.5, 4.6)}${bar('Power', d.pow, 0.85, 1.1)}${bar('Toughness', d.tough, 0.87, 1.11)}</span><span class="mv"><strong>Special: ${d.spec}</strong><span>${d.specTxt}</span></span><span class="mv"><strong>Super: ${d.sup}</strong><span>${d.supTxt}</span></span>`;
  }
  function refresh() {
    const S = STAGES[cfg.stage],
      r = document.documentElement.style;
    r.setProperty('--paint', S.paint);
    r.setProperty('--deep', S.deep);
    if (cfg.mode === 'cup') slot = 0;
    for (const i of [0, 1]) {
      const e = $('slot' + i);
      e.innerHTML = slotHtml(i);
      e.setAttribute('aria-pressed', slot === i);
    }
    $('slot1').disabled = cfg.mode === 'cup';
    const rv = rivalId();
    for (const id in tags) {
      tags[id].classList.toggle('p0', cfg.sel[0] === id);
      tags[id].classList.toggle('p1', rv === id);
    }
    for (const k of ['mode', 'lv', 'stage']) {
      const e = document.querySelector(`input[name=${k}][value="${cfg[k]}"]`);
      if (e) e.checked = true;
    }
    $('lvBox').hidden = cfg.mode === 'two';
    const c = cupNow();
    $('go').textContent = c && c.i ? `Fight ${c.i + 1} of ${c.list.length}` : 'Fight';
    for (const b of ['snd0', 'snd1']) {
      $(b).textContent = cfg.mute ? 'Sound off' : 'Sound on';
      $(b).setAttribute('aria-pressed', cfg.mute);
    }
    place();
    save();
  }
  // The boss joins the pets you can pick once you have won a tournament.
  const choices = () => (Object.keys(cfg.won).length ? [...ROSTER, 'cuda'] : ROSTER);
  function buildTags() {
    const list = choices();
    tags = {};
    $('tags').classList.toggle('nine', list.length > 8);
    $('tags').innerHTML = list
      .map(id => {
        const d = PETS[id];
        return `<button class="tag" data-id="${id}" style="--bg:${d.col}" aria-label="${d.name}, ${d.kind}, ${d.model} by ${d.lab}${cfg.won[id] ? ', tournament winner' : ''}"><span class="disc"><canvas width="184" height="184"></canvas>${cfg.won[id] ? STAR : ''}</span><b>${d.name}</b><small>${d.model}</small></button>`;
      })
      .join('');
    for (const b of qa('.tag')) {
      tags[b.dataset.id] = b;
      portrait(b.querySelector('canvas'), b.dataset.id, 184);
      b.onclick = () => {
        Snd.wake();
        Snd.play('pick');
        cfg.sel[slot] = b.dataset.id;
        if (slot === 0 && cfg.mode !== 'cup') slot = 1;
        refresh();
      };
    }
  }
  function build() {
    buildTags();
    const seg = (id, title, name, o) =>
      `<fieldset id="${id}"><legend>${title}</legend><div class="seg">${o.map(([v, t, cls]) => `<label class="${cls || ''}"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><span>${t}</span></label>`).join('')}</div></fieldset>`;
    $('opts').innerHTML =
      seg(
        'modeBox',
        'Game',
        'mode',
        Object.entries(MODES).map(([v, t]) => [v, t, v === 'two' ? 'keys-only' : '']),
      ) +
      seg(
        'lvBox',
        'Computer',
        'lv',
        LEVELS.map((t, i) => [i, t]),
      ) +
      seg(
        'stBox',
        'Bench',
        'stage',
        Object.entries(STAGES).map(([v, s]) => [v, s.name.replace(' bench', '')]),
      ) +
      '<button class="go" id="go">Fight</button>';
    $('opts').onchange = e => {
      const n = e.target.name;
      cfg[n] = n === 'lv' ? +e.target.value : e.target.value;
      if (n === 'mode') slot = 0;
      refresh();
    };
    for (const i of [0, 1])
      $('slot' + i).onclick = () => {
        slot = i;
        refresh();
      };
    $('go').onclick = fight;
  }

  // ---------- starting and ending a match ----------
  function fight() {
    Snd.wake();
    Snd.mute(cfg.mute);
    const c = cupNow(),
      lv = c ? Math.min(2, cfg.lv + (c.i > 3 ? 1 : 0)) : cfg.lv,
      ids = [cfg.sel[0], rivalId()];
    screen = 'fight';
    paused = false;
    $('home').hidden = true;
    $('fight').hidden = false;
    $('end').hidden = true;
    $('paused').hidden = true;
    $('pad').hidden = !touch || cfg.mode === 'watch';
    G.f = [pet(ids[0], 0, cfg.mode === 'watch' ? cfg.lv : null), pet(ids[1], 1, cfg.mode === 'two' ? null : lv)];
    G.round = 1;
    G.fx = [];
    G.easyHelp = lv === 0 && (cfg.mode === 'one' || cfg.mode === 'cup');
    G.sim = false;
    H.forEach((h, i) => (h.nm.textContent = PETS[ids[i]].name));
    const K = (k, t) => `<span>${k.map(x => `<kbd>${x}</kbd>`).join('')}${t}</span>`;
    $('hint').hidden = touch || cfg.mode === 'watch';
    $('hint').innerHTML =
      cfg.mode === 'two'
        ? `<div>${K(['A', 'D', 'W', 'S'], 'move, jump, block')}${K(['F', 'G', 'H', 'T'], 'attack')}</div><div>${K(['←', '→', '↑', '↓'], 'move, jump, block')}${K(['J', 'K', 'L', 'I'], 'attack')}</div>`
        : `<div>${K(['A', 'D'], 'move')}${K(['W'], 'jump')}${K(['S'], 'block')}</div><div>${K(['F'], 'jab')}${K(['G'], 'heavy')}${K(['H'], 'special')}${K(['T'], 'super')}</div>`;
    G.on = events;
    startRound();
    Snd.music(cfg.stage);
    aim(true);
    cv.focus({ preventScroll: true });
  }
  function events(n, d) {
    if (n === 'round') {
      banner(
        G.round > 2 ? 'Final round' : 'Round ' + G.round,
        G.round === 1 ? `${G.f[0].d.model} against ${G.f[1].d.model === 'The chips' ? 'Nvidia' : G.f[1].d.model}` : '',
      );
      Snd.play('ready');
    }
    if (n === 'fight') {
      banner('Fight!', '', 700);
      Snd.play('fight');
    }
    if (n === 'super') banner(d.d.sup, '', 760);
    if (n === 'over') {
      banner(
        d.why === 'time' ? 'Timed out' : 'Deprecated!',
        d.w
          ? d.w.hp >= 99.5
            ? `${d.w.d.name} scored 100%`
            : `${d.w.d.name} wins the round`
          : 'A tie. Same round again.',
        2400,
      );
    }
    if (n === 'end') finish(d);
  }
  function finish(w) {
    Snd.music(null);
    Snd.play('win');
    $('banner').textContent = '';
    const c = cupNow(),
      mine = w.side === 0,
      champ = c && mine && c.i === c.list.length - 1;
    if (c && mine) c.i = champ ? 0 : c.i + 1;
    const first = champ && !Object.keys(cfg.won).length;
    if (champ) {
      cfg.cup = null;
      cfg.won[w.id] = 1;
      buildTags();
    }
    $('endT').textContent = champ ? 'State of the art' : c && !mine ? `${w.d.name} stops you` : `${w.d.name} wins`;
    $('endQ').textContent = champ
      ? `${w.d.name} beat all eight rivals. The title should last about two weeks.${first ? ' You can now play as Barra Cuda.' : ''}`
      : '“' + w.d.win + '”';
    $('path').innerHTML = c && !champ ? c.list.map((_, i) => `<i class="${i < c.i ? 'on' : ''}"></i>`).join('') : '';
    $('again').textContent = champ
      ? 'New tournament'
      : c
        ? mine
          ? `Next: ${PETS[c.list[c.i]].name}`
          : 'Try again'
        : 'Fight again';
    portrait($('endC'), w.id, 380, 'win');
    $('end').hidden = false;
    $('again').focus();
    save();
  }
  function home() {
    Snd.music(null);
    $('banner').textContent = '';
    clearTimeout(banT);
    screen = 'home';
    paused = false;
    for (const i of ['fight', 'end', 'paused']) $(i).hidden = true;
    $('home').hidden = false;
    G.f = [];
    refresh();
    aim(true);
    $('go').focus({ preventScroll: true });
  }
  function pause(on) {
    if (screen !== 'fight' || G.phase === 'end' || paused === on) return;
    paused = on;
    $('paused').hidden = !on;
    for (const f of G.f) for (const k in f.hold) f.hold[k] = 0;
    Snd.music(on ? null : cfg.stage);
    if (on) $('resume').focus();
    else cv.focus({ preventScroll: true });
  }
  let helpFrom;
  function help(on) {
    if (on) helpFrom = document.activeElement;
    $('help').hidden = !on;
    if (on) $('helpX').focus();
    else helpFrom?.focus?.();
  }

  // ---------- controls ----------
  const K1 = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyF: 'jab', KeyG: 'heavy', KeyH: 'spec', KeyT: 'sup' },
    K2 = {
      ArrowLeft: 'l',
      ArrowRight: 'r',
      ArrowUp: 'u',
      ArrowDown: 'd',
      KeyJ: 'jab',
      KeyK: 'heavy',
      KeyL: 'spec',
      KeyI: 'sup',
      Numpad1: 'jab',
      Numpad2: 'heavy',
      Numpad3: 'spec',
      Numpad0: 'sup',
    },
    tap = [{}, {}];
  function act(side, a, down) {
    const f = G.f[side];
    if (!f || f.ai) return;
    if (a === 'l' || a === 'r' || a === 'd') f.hold[a] = down ? 1 : 0;
    if (!down) return;
    if (a !== 'l' && a !== 'r' && a !== 'd') press(f, a);
    if (a === 'l' || a === 'r') {
      const n = performance.now();
      if (tap[side].a === a && n - tap[side].t < 260) {
        f.dashTo = a === 'r' ? 1 : -1;
        press(f, 'dash');
        tap[side].a = '';
      } else tap[side] = { a, t: n };
    }
  }
  function key(e, down) {
    if (screen !== 'fight') return;
    const a1 = K1[e.code],
      a2 = K2[e.code] || (e.code === 'Space' && cfg.mode !== 'two' ? 'u' : '');
    const sheet = !$('end').hidden || !$('paused').hidden || !$('help').hidden;
    if (down && !e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) {
      if (!$('help').hidden) help(false);
      else pause(!paused);
      e.preventDefault();
      return;
    }
    if ((sheet && down) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (a1 || a2) {
      e.preventDefault();
      if (down && e.repeat) return;
      if (a1) act(0, a1, down);
      if (a2) act(cfg.mode === 'two' ? 1 : 0, a2, down);
    }
  }
  addEventListener('keydown', e => {
    if (screen === 'home' && e.code === 'Escape' && !$('help').hidden) help(false);
    key(e, true);
  });
  addEventListener('keyup', e => key(e, false));
  const fingers = new Map();
  const lift = id => {
    const b = fingers.get(id);
    if (b) {
      fingers.delete(id);
      if (![...fingers.values()].includes(b)) {
        b.classList.remove('on');
        act(0, b.dataset.a, false);
      }
    }
  };
  const at = e => {
    const el = document.elementFromPoint(e.clientX, e.clientY),
      b = el && el.closest('#pad button'),
      was = fingers.get(e.pointerId);
    if (b === was) return;
    lift(e.pointerId);
    if (b) {
      fingers.set(e.pointerId, b);
      b.classList.add('on');
      act(0, b.dataset.a, true);
    }
  };
  $('pad').addEventListener('pointerdown', e => {
    e.preventDefault();
    if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
    at(e);
  });
  addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) at(e);
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => lift(e.pointerId));
  $('pad').addEventListener('contextmenu', e => e.preventDefault());
  addEventListener(
    'pointerdown',
    e => {
      if (e.pointerType === 'touch' && !touch) {
        touch = true;
        document.body.classList.add('touch');
        if (screen === 'fight' && cfg.mode !== 'watch' && cfg.mode !== 'two') {
          $('pad').hidden = false;
          $('hint').hidden = true;
        }
      }
    },
    true,
  );

  $('pause').onclick = () => pause(true);
  $('resume').onclick = () => pause(false);
  $('quit').onclick = $('back').onclick = home;
  $('again').onclick = () => {
    if (cfg.mode === 'cup') {
      refresh();
    }
    fight();
  };
  $('how').onclick = $('how2').onclick = () => help(true);
  $('helpX').onclick = () => help(false);
  for (const b of ['snd0', 'snd1'])
    $(b).onclick = () => {
      cfg.mute = !cfg.mute;
      Snd.wake();
      Snd.mute(cfg.mute);
      for (const x of ['snd0', 'snd1']) {
        $(x).textContent = cfg.mute ? 'Sound off' : 'Sound on';
        $(x).setAttribute('aria-pressed', cfg.mute);
      }
      save();
    };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
  });
  addEventListener('blur', () => {
    if (screen === 'fight' && cfg.mode !== 'watch') pause(true);
  });

  function start(d) {
    load(d && d.sel ? d : null);
    if (touch) {
      document.body.classList.add('touch');
      if (cfg.mode === 'two') cfg.mode = 'one';
    }
    Snd.mute(cfg.mute);
    build();
    refresh();
    new ResizeObserver(resize).observe($('app'));
    resize();
    requestAnimationFrame(frame);
    document.fonts
      ?.load('30px "Bagel Fat One"')
      .then(() => {
        fontsOk = 1;
        aim(true);
      })
      .catch(() => {});
  }
  window.claude?.hot?.snapshot?.(() => cfg);
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data);
  window.Brawl = {
    G,
    cfg,
    sim,
    fight,
    home,
    step,
    render,
    aim,
    pose,
    drawPet,
    get ctx() {
      return ctx;
    },
    setPaused(v) {
      paused = v;
    },
  }; // for testing
}
