// Drawings of the pets and the things they throw.
// Every pet is drawn facing right, feet at (0,0), up is negative y.
// p = pose: t (frames), walk (phase), arm (light attack -0.35..1), leg (heavy attack -0.35..1),
//     eye ('ok','mad','hurt','ko','win'), blink, guard (0..1), go (0 or 1, legs moving)

const TAU = Math.PI * 2;
const pathCache = new Map();
const sv = s => {
  let p = pathCache.get(s);
  if (!p) pathCache.set(s, (p = new Path2D(s)));
  return p;
};
const ov = (x, y, a, b = a, r = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, a, b, r, 0, TAU);
  return p;
};
const rr = (x, y, w, h, r) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const mix = (a, b, k) => a + (b - a) * k;
const pos = v => Math.max(0, v);

let lightX = -6; // flips with the pet so light always comes from the top left

function part(c, p, fill, shade, line, lw = 4, dy = -7) {
  c.save();
  c.fillStyle = shade;
  c.fill(p);
  c.clip(p);
  c.translate(lightX, dy);
  c.fillStyle = fill;
  c.fill(p);
  c.restore();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.stroke(p);
  }
}
// several round shapes joined into one fluffy shape
function cloud(c, list, fill, shade, line, lw = 4) {
  const p = new Path2D();
  for (const [x, y, r, b] of list) {
    p.moveTo(x + r, y);
    p.ellipse(x, y, r, b || r, 0, 0, TAU);
  }
  c.strokeStyle = line;
  c.lineWidth = lw * 2;
  c.stroke(p);
  part(c, p, fill, shade);
}
function limb(c, q, w, fill, line, cap = 'round') {
  const p = new Path2D();
  p.moveTo(q[0], q[1]);
  if (q.length > 4) p.quadraticCurveTo(q[2], q[3], q[4], q[5]);
  else p.lineTo(q[2], q[3]);
  c.lineCap = cap;
  c.strokeStyle = line;
  c.lineWidth = w + 7;
  c.stroke(p);
  c.strokeStyle = fill;
  c.lineWidth = w;
  c.stroke(p);
}
function stroke(c, d, col, w = 4) {
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke(typeof d === 'string' ? sv(d) : d);
}

function eye(c, x, y, r, p, ink = '#1a1320') {
  c.save();
  c.translate(x, y);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = ink;
  c.lineWidth = Math.max(3, r * 0.34);
  const l = (...a) => {
    c.beginPath();
    c.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
    c.stroke();
  };
  if (p.eye === 'ko') {
    l(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7);
    l(r * 0.7, -r * 0.7, -r * 0.7, r * 0.7);
  } else if (p.eye === 'hurt') l(-r * 0.6, -r * 0.7, r * 0.6, 0, -r * 0.6, r * 0.7);
  else if (p.eye === 'win') {
    c.beginPath();
    c.arc(0, r * 0.3, r * 0.75, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
  } else if (p.blink) l(-r * 0.7, 0, r * 0.7, 0);
  else {
    c.fillStyle = '#fff';
    c.fill(ov(0, 0, r * 0.92, r));
    c.lineWidth = 3;
    c.stroke(ov(0, 0, r * 0.92, r));
    c.fillStyle = ink;
    c.fill(ov(r * 0.26, r * 0.06, r * 0.52, r * 0.62));
    c.fillStyle = '#fff';
    c.fill(ov(r * 0.08, -r * 0.24, r * 0.2));
    if (p.eye === 'mad') {
      c.lineWidth = Math.max(4, r * 0.4);
      l(-r * 1.05, -r * 1.25, r * 1.05, -r * 0.62);
    }
  }
  c.restore();
}
function mouth(c, x, y, w, p, ink = '#1a1320', tongue = '#ff7a7a') {
  c.save();
  c.translate(x, y);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = ink;
  c.lineWidth = 3.5;
  if (p.eye === 'win' || p.eye === 'mad') {
    const h = p.eye === 'win' ? w * 0.75 : w * 0.5,
      q = new Path2D();
    q.moveTo(-w * 0.5, 0);
    q.quadraticCurveTo(0, w * 0.12, w * 0.5, 0);
    q.quadraticCurveTo(w * 0.35, h, 0, h);
    q.quadraticCurveTo(-w * 0.35, h, -w * 0.5, 0);
    q.closePath();
    c.fillStyle = ink;
    c.fill(q);
    c.save();
    c.clip(q);
    c.fillStyle = tongue;
    c.fill(ov(0, h * 1.05, w * 0.3, h * 0.5));
    c.restore();
    c.stroke(q);
  } else if (p.eye === 'hurt' || p.eye === 'ko') {
    c.fillStyle = ink;
    c.fill(ov(0, w * 0.2, w * 0.22, w * 0.28));
  } else {
    c.beginPath();
    c.moveTo(-w * 0.4, 0);
    c.quadraticCurveTo(0, w * 0.34, w * 0.4, 0);
    c.stroke();
  }
  c.restore();
}
function star4(c, x, y, r, fill, line, rot = 0, lw = 4) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(0, -r);
  for (let i = 1; i <= 4; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 2;
    c.quadraticCurveTo(0, 0, Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.lineJoin = 'round';
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = lw * 2;
    c.stroke();
  }
  c.fillStyle = fill;
  c.fill();
  c.restore();
}
const wob = (p, s = 0.08, a = 2) => Math.sin(p.t * s) * a;
// a heavy swing travels from behind, over the head, to the front
function swing(l, r0, r1, cy) {
  const k = pos(l),
    a = mix(-2.35 + Math.min(0, l) * 0.9, 0.12, k),
    r = mix(r0, r1, k);
  return [Math.cos(a) * r, cy + Math.sin(a) * r, a];
}

// ---------- the pets ----------
function pincer(c, x, y, rot, s, A, S, L) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  part(
    c,
    sv('M-16,2 C-20,-24 12,-36 40,-18 C28,-14 19,-8 17,-2 C24,-1 33,3 38,11 C22,28 -12,26 -16,2Z'),
    A,
    S,
    L,
    4 / s,
  );
  c.restore();
}
const draw = {
  pinch(c, p) {
    const A = '#f07b43',
      S = '#c8512a',
      L = '#551a0e',
      b = wob(p, 0.09);
    for (let i = 0; i < 4; i++) {
      const x = -33 + i * 22,
        o = i < 2 ? -1 : 1,
        s = Math.sin(p.walk + i * 1.7) * 8 * p.go;
      limb(c, [x, -34, x + o * 20, -34, x + o * 15 + s, -5 - pos(Math.cos(p.walk + i * 1.7)) * 6 * p.go], 8, S, L);
    }
    const [hx, hy, ha] = swing(p.leg, 58, 98, -66),
      g = p.guard;
    const bx = p.leg ? hx : mix(-58, -52, g),
      by = p.leg ? hy : mix(-74 + b, -104, g);
    if (!p.leg) {
      limb(c, [-34, -56, (bx - 40) / 2 - 8, by + 24, bx, by], 11, S, L);
      pincer(c, bx, by, mix(-2.1, -1.2, g), 0.86, A, S, L);
    }
    part(
      c,
      sv('M-54,-46 C-56,-86 -26,-100 0,-100 C28,-100 56,-86 54,-46 C52,-26 26,-19 0,-19 C-26,-19 -52,-26 -54,-46Z'),
      A,
      S,
      L,
    );
    c.save();
    c.translate(-24, -66); // sunburst freckle
    for (let i = 0; i < 9; i++) {
      c.rotate(TAU / 9);
      stroke(c, 'M0,-4 L0,-13', '#ffd8b5', 4);
    }
    c.restore();
    limb(c, [6, -94, 4, -106, 7, -114 + b], 6, A, L);
    limb(c, [32, -90, 34, -102, 34, -110 + b], 6, A, L);
    eye(c, 7, -118 + b, 12, p);
    eye(c, 35, -114 + b, 12, p);
    mouth(c, 26, -62, 24, p);
    const ax = mix(56 + pos(p.arm) * 48 + Math.min(0, p.arm) * 40, 66, g),
      ay = mix(-50 - pos(p.arm) * 12 + b, -84, g);
    limb(c, [38, -44, 48, -30, ax - 8, ay + 4], 11, S, L);
    pincer(c, ax, ay, mix(-0.35 + pos(p.arm) * 0.3, -1.3, g), 1, A, S, L);
    if (p.leg) {
      limb(c, [-6, -88, hx * 0.4, hy - 14, hx, hy], 12, S, L);
      pincer(c, hx, hy, ha + 0.15, 1.35, A, S, L);
    }
  },

  hexa(c, p) {
    const A = '#21b591',
      S = '#128068',
      L = '#07362d',
      b = wob(p, 0.07, 3);
    const tent = (x0, x1, y1, w, i) => {
      const s = Math.sin(p.walk + i * 1.1) * 9 * p.go + Math.sin(p.t * 0.06 + i) * 2;
      limb(c, [x0, -48, x0 + (x1 - x0) * 0.25, -6, x1 + s, y1], w, i % 2 ? A : S, L);
    };
    tent(-26, -62, -12, 13, 0);
    tent(-15, -36, -5, 13, 2);
    tent(24, 44, -6, 13, 3);
    const g = p.guard,
      [hx, hy] = swing(p.leg, 74, 104, -70);
    if (p.leg) limb(c, [-20, -60, hx * 0.3 - 12, hy - 34, hx - 10, hy - 12], 14, S, L);
    part(c, sv('M-46,-58 C-56,-138 50,-144 48,-60 C46,-36 -44,-34 -46,-58Z'), A, S, L);
    c.save();
    c.translate(-19, -112 + b * 0.3); // six-petal flower
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      c.fillStyle = '#fff';
      c.strokeStyle = L;
      c.lineWidth = 3;
      const q = ov(0, -11, 6.5, 9.5, 0.35);
      c.fill(q);
      c.stroke(q);
    }
    c.fillStyle = '#ffcf3d';
    c.fill(ov(0, 0, 6));
    c.stroke(ov(0, 0, 6));
    c.restore();
    c.fillStyle = '#ff9d8a';
    c.globalAlpha = 0.6;
    c.fill(ov(-6, -64, 7, 4));
    c.fill(ov(42, -64, 5, 4));
    c.globalAlpha = 1;
    eye(c, 8, -82, 13, p);
    eye(c, 34, -82, 12, p);
    mouth(c, 22, -62, 20, p);
    tent(-2, -12, -4, 14, 1);
    tent(10, 18, -4, 14, 5);
    const a = pos(p.arm),
      ax = mix(58 + a * 52 + Math.min(0, p.arm) * 50, 44, g),
      ay = mix(-34 - a * 32, -92, g);
    limb(c, [26, -50, mix(44, 62, a), mix(-6, -44, a) - g * 40, ax, ay], 14, A, L);
    c.fillStyle = '#c9f7e8';
    c.fill(ov(ax, ay + 1, 4));
    c.fill(ov(ax - 11, ay + 6 + g * 4, 3));
    if (p.leg) limb(c, [16, -60, hx * 0.5 + 10, hy - 40, hx, hy], 16, A, L);
  },

  twins(c, p) {
    const A = '#62adff',
      S = '#3b7fe0',
      L = '#142a5e',
      F = '#ffe5cb',
      b = wob(p, 0.08),
      g = p.guard,
      sw = Math.sin(p.walk) * 12 * p.go;
    const tail = [-22, -34, -76, -20, -62, -76 + b * 2];
    limb(c, tail, 8, S, L);
    star4(c, tail[4], tail[5] - 8, 17, '#ffcc2f', L, p.t * 0.02, 2.5);
    limb(c, [-14, -34, -20, -20, -16 - sw, -8], 15, S, L);
    limb(c, [14, -34, 18, -20, 18 + sw, -8], 15, A, L);
    limb(c, [-22, -66, mix(-46, 10, g), -56, mix(-38, 34, g), mix(-36 + b, -86, g)], 12, S, L);
    part(c, sv('M-28,-28 C-34,-64 -22,-80 2,-80 C26,-80 34,-62 28,-28 C22,-18 -22,-18 -28,-28Z'), A, S, L);
    c.fillStyle = F;
    c.fill(ov(8, -44, 15, 19));
    const head = (A, S, x, y, s) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      part(c, ov(-36, -2, 13), A, S, L, 4 / s);
      c.fillStyle = F;
      c.fill(ov(-36, -2, 6));
      part(c, sv('M-34,2 C-38,-38 38,-40 38,0 C38,28 22,32 2,32 C-18,32 -32,24 -34,2Z'), A, S, L, 4 / s);
      c.fillStyle = F;
      c.fill(sv('M-12,-2 C-12,-22 10,-20 13,-10 C16,-20 36,-20 34,0 C40,10 32,28 12,28 C-8,28 -16,14 -12,-2Z'));
      eye(c, 2, -3, 10, p);
      eye(c, 25, -3, 9.5, p);
      mouth(c, 15, 12, 19, p);
      c.restore();
    };
    head(A, S, 4, -98 + b, 1);
    const l = p.leg,
      k = pos(l),
      tx = mix(-2 + Math.min(0, l) * 26, 84, k),
      ty = mix(-146 + b * 1.6 + pos(-l) * 10, -84, k),
      rot = k * 0.5;
    c.save();
    c.translate(tx, ty);
    c.rotate(rot); // the little twin
    const A2 = '#ef86d8',
      S2 = '#c255ad';
    limb(c, [-8, 14, -20 - k * 16, 22, -14 - k * 24, 26], 7, S2, L);
    limb(c, [8, 14, 16, 22, 14 - k * 20, 27], 7, A2, L);
    part(c, ov(0, 12, 15, 14), A2, S2, L);
    head(A2, S2, 1, -12, 0.62);
    limb(c, [9, 10, 20, 8, 24 + k * 6, mix(-2, 6, k)], 6, A2, L);
    c.restore();
    const a = pos(p.arm),
      ax = mix(42 + a * 56 + Math.min(0, p.arm) * 50, 46, g),
      ay = mix(-50 - a * 10 + b, -88, g);
    limb(c, [20, -66, mix(38, 44, a), mix(-46, -64, a), ax, ay], 13, A, L);
    part(c, ov(ax + 4, ay, 11), F, '#e8bd96', L);
    c.strokeStyle = '#ff5346';
    c.lineWidth = 5;
    c.lineCap = 'butt';
    const vx = ax - 24,
      vy = mix(-64, ay, 0.62);
    c.beginPath();
    c.moveTo(ax - 12, ay - 9 - g * 2);
    c.lineTo(ax - 13, ay + 9);
    c.stroke();
  },

  orbit(c, p) {
    const A = '#98a0b3',
      S = '#6b7286',
      L = '#14151d',
      W = '#f4f4f2',
      WS = '#cdd2dc',
      b = wob(p, 0.08),
      g = p.guard,
      sw = Math.sin(p.walk) * 12 * p.go;
    const k = pos(p.leg),
      swg = swing(p.leg, 70, 112, -52);
    const tail = p.leg
      ? [-8, -34, swg[0] * 0.5 - 20 * (1 - k), swg[1] - 24, swg[0], swg[1]]
      : [-18, -32, -66, -10, -64, -64 + b * 2];
    const drawTail = () => {
      limb(c, tail, 23, A, L);
      const q = new Path2D();
      q.moveTo(tail[0], tail[1]);
      q.quadraticCurveTo(...tail.slice(2));
      c.setLineDash([10, 13]);
      c.lineDashOffset = -6;
      c.lineCap = 'butt';
      c.strokeStyle = '#2b2d3a';
      c.lineWidth = 23;
      c.stroke(q);
      c.setLineDash([]);
      c.fillStyle = '#2b2d3a';
      c.fill(ov(tail[4], tail[5], 11.5));
    };
    if (!p.leg || k < 0.4) drawTail();
    limb(c, [-14, -34, -18, -20, -16 - sw, -9], 16, WS, L);
    limb(c, [14, -34, 18, -20, 18 + sw, -9], 16, W, L);
    limb(c, [-20, -62, mix(-44, 8, g), -54, mix(-36, 34, g), mix(-34 + b, -84, g)], 13, WS, L);
    part(c, sv('M-28,-26 C-34,-62 -24,-76 2,-76 C28,-76 34,-60 29,-26 C22,-16 -22,-16 -28,-26Z'), W, WS, L);
    c.fillStyle = '#2b2d3a';
    c.fill(rr(2, -56, 20, 14, 4));
    c.fillStyle = '#ff5346';
    c.fill(ov(8, -49, 3));
    c.fillStyle = '#62d8e6';
    c.fill(ov(16, -49, 3));
    c.save();
    c.translate(3, -104 + b);
    part(c, sv('M-32,-16 L-28,-42 L-8,-30Z'), A, S, L);
    part(c, sv('M12,-30 L30,-42 L34,-16Z'), A, S, L);
    part(c, sv('M-36,2 C-36,-30 -14,-36 4,-36 C24,-36 38,-24 38,0 C38,20 22,30 6,30 C-16,30 -34,22 -36,2Z'), A, S, L);
    c.fillStyle = '#23242f';
    c.fill(sv('M-30,4 C-22,-18 0,-14 12,-8 C22,-16 36,-12 37,2 C32,14 18,10 13,6 C4,14 -20,18 -30,4Z'));
    part(c, sv('M-2,14 C2,4 24,4 30,14 C30,26 18,29 12,29 C2,29 -4,24 -2,14Z'), W, WS);
    eye(c, 2, -2, 10, p, '#14151d');
    eye(c, 26, -2, 9.5, p, '#14151d');
    c.fillStyle = L;
    c.fill(ov(17, 11, 5.5, 4));
    mouth(c, 15, 18, 15, p);
    c.restore();
    c.save();
    c.translate(3, -106 + b); // helmet
    c.fillStyle = 'rgba(190,240,255,.2)';
    c.fill(ov(0, 0, 53));
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.stroke(ov(0, 0, 53));
    c.strokeStyle = L;
    c.lineWidth = 3;
    c.stroke(ov(0, 0, 56));
    c.strokeStyle = 'rgba(255,255,255,.85)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, 43, Math.PI * 1.12, Math.PI * 1.36);
    c.stroke();
    part(c, rr(-30, 44, 60, 12, 6), W, WS, L);
    c.restore();
    const a = pos(p.arm),
      ax = mix(42 + a * 56 + Math.min(0, p.arm) * 50, 48, g),
      ay = mix(-46 - a * 14 + b, -84, g);
    limb(c, [20, -62, 40, mix(-44, -60, a), ax, ay], 14, W, L);
    part(c, ov(ax + 4, ay, 12), '#3a3d4d', '#23242f', L);
    if (p.leg && k >= 0.4) drawTail();
  },

  lloyd(c, p) {
    const A = '#fffaf0',
      S = '#e2d2b8',
      L = '#46311f',
      F = '#f3c9a0',
      b = wob(p, 0.07),
      g = p.guard,
      k = pos(p.leg),
      a = p.arm;
    const leg = (x, ph, col, kick) => {
      const s = Math.sin(p.walk + ph) * 13 * p.go,
        X = kick ? mix(x + s, 88, k) : x + s,
        Y = kick ? mix(-6, -62 + kick * 16, k) : -6;
      limb(c, [x, -38, mix(x, x + 26, kick ? k : 0), mix(-22, -44, kick ? k : 0), X, Y], 11, col, L);
      c.fillStyle = L;
      c.fill(rr(X - 9, Y - 2, 18, 10, 4));
    };
    c.save();
    c.rotate(-0.22 * k);
    leg(-30, 0, S);
    leg(18, 3, S, 1);
    part(c, ov(-56, -70 + b, 13, 11), A, S, L);
    const hx = 40 + pos(a) * 58 + Math.min(0, a) * 40 - g * 26,
      hy = -140 + pos(a) * 52 + b + g * 12;
    limb(c, [24, -66, 28 - pos(a) * 8, -104, hx - 8, hy + 14], 27, A, L);
    cloud(
      c,
      [
        [-34, -58, 22],
        [-14, -66, 25],
        [12, -66, 24],
        [30, -56, 20],
        [-24, -44, 19],
        [4, -44, 21],
        [24, -44, 18],
      ],
      A,
      S,
      L,
    );
    limb(c, [24, -66, 28 - pos(a) * 8, -104, hx - 8, hy + 14], 20, A, A);
    leg(-18, 2.6, A);
    leg(32, 5.4, A, 2);
    // blue scarf with a two-loop knot
    const nx = 26,
      ny = -82;
    limb(c, [nx - 15, ny + 1, nx, ny + 9, nx + 17, ny - 1], 9, '#2f7bff', L);
    c.save();
    c.translate(nx + 13, ny + 4);
    c.rotate(0.12);
    for (const s of [-1, 1]) part(c, ov(s * 11, 0, 11, 7), '#2f7bff', '#1955c9', L, 3, -3);
    c.restore();
    c.save();
    c.translate(hx, hy);
    c.rotate(pos(a) * 0.25);
    part(c, sv('M-16,-14 C-26,-40 -18,-50 -12,-48 C-6,-46 -4,-28 -6,-16Z'), A, S, L);
    part(c, sv('M2,-16 C0,-40 8,-50 14,-46 C18,-42 12,-24 10,-14Z'), A, S, L);
    part(c, sv('M-24,2 C-24,-22 6,-26 18,-14 C34,-12 44,-4 42,8 C40,20 18,22 4,20 C-14,20 -24,14 -24,2Z'), A, S, L);
    c.fillStyle = F;
    c.fill(sv('M20,-8 C32,-10 41,-3 39,8 C37,17 24,18 18,14 C12,8 12,-4 20,-8Z'));
    cloud(
      c,
      [
        [-12, -20, 9],
        [0, -24, 10],
        [10, -18, 7],
      ],
      A,
      S,
      L,
      3,
    );
    eye(c, 4, -3, 9, p, '#2b1c12');
    c.fillStyle = L;
    c.fill(ov(33, -1, 2.4, 1.8));
    mouth(c, 28, 7, 16, p, '#2b1c12');
    c.restore();
    c.restore();
  },

  fathom(c, p) {
    const A = '#4255e0',
      S = '#2a35a8',
      L = '#0e1346',
      B = '#eef3ff',
      b = wob(p, 0.06, 3),
      g = p.guard,
      k = pos(p.leg);
    const [hx, hy, ha] = swing(p.leg, 80, 108, -56);
    const fl = (x, y, r) => {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      part(c, sv('M-10,0 C6,-8 22,-34 38,-32 C36,-16 28,-6 20,0 C28,6 36,16 38,32 C22,34 6,8 -10,0Z'), A, S, L);
      c.restore();
    };
    if (!p.leg) {
      limb(c, [-44, -34, -84, -22, -80, -58 + b], 22, S, L);
      fl(-80, -62 + b, -1.75 + b * 0.02);
    } else if (k < 0.5) {
      limb(c, [-36, -50, hx * 0.8 - 20, hy, hx, hy], 22, S, L);
      fl(hx, hy, ha);
    }
    part(c, ov(-18, -9, 19, 9), S, S, L);
    part(c, ov(26, -9, 19, 9), A, S, L);
    part(c, ov(mix(-40, 20, g), mix(-50, -64, g), 24, 10, 0.9), S, S, L);
    const body = sv(
      'M-62,-44 C-64,-104 -22,-130 20,-124 C60,-118 72,-82 62,-44 C52,-14 -8,-10 -34,-16 C-52,-20 -61,-30 -62,-44Z',
    );
    part(c, body, A, S, L);
    c.save();
    c.clip(body);
    c.fillStyle = B;
    c.fill(sv('M-40,-6 C-20,-50 30,-60 80,-56 L80,10 L-40,10Z'));
    c.strokeStyle = '#b9c6ee';
    c.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-10 + i * 17, 0);
      c.quadraticCurveTo(-4 + i * 18, -30, 12 + i * 17, -40);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = L;
    c.lineWidth = 4;
    c.stroke(body);
    c.fillStyle = L;
    c.fill(ov(2, -122, 8, 3)); // water spout
    const h = 16 + Math.sin(p.t * 0.12) * 5 + (p.eye === 'win' ? 18 : 0);
    stroke(
      c,
      `M2,-126 C2,${(-134 - h) | 0} -10,${(-140 - h) | 0} -16,${(-132 - h) | 0} M2,-126 C2,${(-134 - h) | 0} 14,${(-140 - h) | 0} 20,${(-132 - h) | 0}`,
      '#7fe0ff',
      6,
    );
    if (pathCache.size > 600) pathCache.clear();
    eye(c, 22, -78, 11, p, '#0e1346');
    eye(c, 50, -78, 10, p, '#0e1346');
    mouth(c, 42, -56, 26, p, '#0e1346');
    const a = pos(p.arm),
      ax = mix(24 + a * 62 + Math.min(0, p.arm) * 34, 50, g),
      ay = mix(-34 - a * 22, -66, g);
    limb(c, [6, -48, 14 + a * 26, -34 - a * 14 - g * 16, ax, ay], 17, A, L);
    if (p.leg && k >= 0.5) {
      limb(c, [10, -104, hx * 0.7, hy - 34, hx - 6, hy], 24, A, L);
      fl(hx, hy, ha + 0.2);
    }
  },

  minou(c, p) {
    const L = '#3b0d06',
      cols = ['#ffd52e', '#ffae17', '#ff8412', '#f9561b', '#dc2412'],
      b = wob(p, 0.09),
      g = p.guard,
      sw = Math.sin(p.walk) * 13 * p.go,
      k = pos(p.leg);
    const bands = (q, y0, y1) => {
      c.save();
      c.clip(q);
      const h = (y1 - y0) / 5;
      for (let i = 0; i < 5; i++) {
        c.fillStyle = cols[i];
        c.fillRect(-90, y0 + i * h, 200, h + 1);
      }
      c.fillStyle = 'rgba(110,10,30,.2)';
      const s = new Path2D();
      s.rect(-90, y0 - 20, 200, y1 - y0 + 40);
      s.addPath(q, new DOMMatrix([1, 0, 0, 1, lightX * 1.2, -6]));
      c.fill(s, 'evenodd');
      c.restore();
      c.strokeStyle = L;
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.stroke(q);
    };
    limb(c, [-20, -28, -66, -18, -50, -58], 11, cols[3], L);
    limb(c, [-50, -58, -40, -76 + b, -58, -88 + b], 11, cols[1], L);
    limb(c, [-20, -28, -66, -18, -50, -58], 4, cols[3], cols[3]);
    limb(c, [-14, -32, -18, -20, -16 - sw, -8], 14, cols[4], L);
    limb(c, [-20, -62, mix(-44, 8, g), -54, mix(-34, 34, g), mix(-34 + b, -84, g)], 11, cols[2], L);
    if (!p.leg) limb(c, [12, -32, 18, -20, 18 + sw, -8], 14, cols[4], L);
    bands(sv('M-26,-26 C-32,-60 -22,-76 2,-76 C26,-76 32,-58 26,-26 C20,-16 -20,-16 -26,-26Z'), -76, -18);
    // scarf in the wind
    const w1 = Math.sin(p.t * 0.13) * 7,
      w2 = Math.cos(p.t * 0.13) * 8;
    limb(c, [-16, -72, -40, -80 + w1, -64, -70 + w2], 10, '#fff', L);
    limb(c, [-18, -73, 2, -64, 24, -72], 10, '#fff', L);
    c.save();
    c.translate(4, -102 + b);
    bands(
      sv('M-34,2 L-36,-42 L-14,-30 C-4,-33 10,-33 18,-30 L38,-42 L38,2 C38,24 22,30 4,30 C-16,30 -34,24 -34,2Z'),
      -42,
      30,
    );
    c.fillStyle = L;
    c.fill(sv('M-29,-34 L-29,-24 L-20,-28Z'));
    c.fill(sv('M31,-34 L31,-24 L22,-28Z'));
    part(c, sv('M-26,-28 C-34,-46 18,-54 26,-34 C28,-26 -20,-20 -26,-28Z'), '#2a2140', '#171026', L);
    stroke(c, 'M0,-44 L2,-52', L, 5); // beret
    eye(c, 2, -4, 11, p);
    eye(c, 28, -4, 10.5, p);
    c.fillStyle = L;
    c.fill(sv('M11,7 L21,7 L16,12Z'));
    mouth(c, 16, 14, 18, p);
    stroke(c, 'M-16,8 L-34,4 M-16,14 L-33,16 M34,10 L48,6 M34,15 L47,18', L, 2.5);
    c.restore();
    const a = pos(p.arm),
      ax = mix(40 + a * 58 + Math.min(0, p.arm) * 48, 46, g),
      ay = mix(-46 - a * 18 + b, -84, g);
    limb(c, [18, -62, 38, mix(-44, -62, a), ax, ay], 12, cols[1], L);
    part(c, ov(ax + 3, ay, 10.5), cols[0], cols[1], L);
    if (a > 0.3)
      stroke(
        c,
        new Path2D(`M${ax + 10},${ay - 7} l10,-3 M${ax + 13},${ay} l11,0 M${ax + 10},${ay + 7} l10,3`),
        '#fff',
        3.5,
      );
    if (p.leg) {
      const X = mix(10, 96, k),
        Y = mix(-14, -70, k);
      limb(c, [10, -34, mix(28, 50, k), mix(-34, -40, k), X, Y], 15, cols[4], L);
      part(c, ov(X + 3, Y, 13, 11), cols[3], cols[4], L);
    }
  },

  wingman(c, p) {
    const W = '#ffffff',
      WS = '#c9d8de',
      T = '#19a9ac',
      TS = '#0c7579',
      L = '#0d2c36',
      O = '#ffa51f',
      OS = '#d97a0c',
      b = wob(p, 0.08),
      g = p.guard,
      k = pos(p.leg),
      a = p.arm;
    const foot = (x, ph, col) => {
      const s = Math.sin(p.walk + ph) * 12 * p.go;
      limb(c, [x, -26, x + s * 0.5, -14, x + s, -7], 7, col, L);
      part(c, sv(`M${(x + s - 9) | 0},-2 L${(x + s + 2) | 0},-10 L${(x + s + 20) | 0},-1Z`), col, OS, L);
    };
    foot(-10, 0, OS);
    foot(14, Math.PI, O);
    const w1 = Math.sin(p.t * 0.13) * 7,
      w2 = Math.cos(p.t * 0.13) * 8;
    limb(c, [-6, -78, -34, -88 + w1, -58, -76 + w2], 10, '#f2478f', L);
    part(
      c,
      sv('M-66,-64 C-50,-66 -40,-60 -30,-62 C-16,-86 26,-86 36,-58 C42,-32 22,-18 -4,-18 C-34,-18 -52,-34 -66,-64Z'),
      W,
      WS,
      L,
    );
    const hx = 16 + pos(a) * 44 + Math.min(0, a) * 30 - g * 10,
      hy = -108 + pos(a) * 28 + b + g * 14;
    limb(c, [12, -72, 14, -88, hx - 4, hy + 10], 24, T, L);
    limb(c, [-4, -76, 10, -68, 28, -77], 10, '#f2478f', L);
    c.save();
    c.translate(hx, hy);
    c.rotate(pos(a) * 0.22);
    part(c, sv('M22,2 C36,-4 56,2 60,8 C52,15 34,17 22,15Z'), O, OS, L);
    if (p.eye === 'mad' || p.eye === 'win' || p.eye === 'hurt')
      part(c, sv('M22,13 C32,17 46,18 50,16 C44,26 28,26 20,20Z'), OS, OS, L);
    part(c, sv('M-32,0 C-34,-32 28,-38 31,-2 C32,22 14,28 -2,28 C-20,28 -31,18 -32,0Z'), T, TS, L);
    part(c, sv('M-34,-4 C-36,-40 28,-44 32,-12 C12,-20 -14,-18 -22,20 C-32,14 -34,6 -34,-4Z'), '#8b5a33', '#643c1d', L); // flying cap
    stroke(c, 'M-32,-10 C-20,-18 0,-22 10,-20', '#2c1a10', 7);
    for (const [x, r] of [
      [2, 14],
      [26, 12.5],
    ]) {
      c.fillStyle = '#e8b83a';
      c.fill(ov(x, -6, r + 3));
      c.strokeStyle = L;
      c.lineWidth = 3;
      c.stroke(ov(x, -6, r + 3));
      c.fillStyle = '#d5f6ff';
      c.fill(ov(x, -6, r - 1));
      eye(c, x, -6, r - 3, { ...p, eye: p.eye === 'mad' ? 'ok' : p.eye });
      if (p.eye === 'mad') stroke(c, new Path2D(`M${x - 14},-24 L${x + 11},-16`), L, 5);
    }
    c.restore();
    const [wx, wy, wa] = swing(p.leg, 52, 92, -58);
    c.save(); // wing
    if (p.leg) {
      c.translate(0, -56);
      c.rotate(wa);
      part(c, sv('M-8,-14 C30,-28 76,-22 104,-4 C90,0 88,4 78,6 C72,12 62,14 54,14 C40,22 4,22 -8,12Z'), W, WS, L);
    } else {
      c.translate(-6 + g * 22, -56 - g * 12);
      c.rotate(g * -1.5 + Math.sin(p.walk * 2) * 0.12 * p.go);
      part(c, sv('M14,-10 C6,-18 -26,-14 -46,-4 C-38,2 -34,4 -30,6 C-26,14 -8,20 6,14 C16,10 18,0 14,-10Z'), W, WS, L);
      stroke(c, 'M-26,2 C-18,8 -8,9 0,6', WS, 4);
    }
    c.restore();
  },

  cuda(c, p) {
    const A = '#86cf34',
      S = '#569a1c',
      L = '#10220a',
      J = '#34303e',
      JS = '#1d1a25',
      b = wob(p, 0.07),
      g = p.guard,
      k = pos(p.leg),
      sw = Math.sin(p.walk) * 8 * p.go;
    part(c, sv('M-14,-30 C-20,-16 -44,-8 -50,2 C-30,4 -12,0 0,-6 C14,0 34,4 52,2 C46,-8 22,-16 16,-30Z'), A, S, L);
    limb(c, [-20, -84, mix(-52, 6, g), -72, mix(-42 - sw, 38, g), mix(-46 + b, -104, g)], 17, JS, L);
    part(c, ov(mix(-42 - sw, 38, g), mix(-42 + b, -106, g), 12), S, S, L);
    part(c, sv('M-10,-150 C-34,-170 -44,-150 -46,-130 C-40,-124 -30,-118 -26,-116Z'), S, S, L);
    part(
      c,
      sv(
        'M-24,-24 C-42,-70 -40,-132 -10,-152 C18,-166 66,-150 88,-134 C76,-124 50,-120 32,-114 C38,-76 32,-40 22,-24Z',
      ),
      A,
      S,
      L,
    );
    c.fillStyle = '#e9f7cf';
    c.fill(sv('M28,-112 C34,-80 28,-48 20,-26 L4,-26 C10,-60 10,-90 6,-104Z'));
    part(c, sv('M24,-116 C44,-116 66,-114 78,-118 C72,-104 44,-98 26,-102Z'), A, S, L);
    c.fillStyle = '#fff';
    c.fill(sv('M32,-120 L37,-110 L42,-120 L47,-111 L52,-121 L57,-113 L62,-123 L67,-116 L72,-126Z'));
    part(c, sv('M-34,-100 C-14,-92 8,-92 32,-102 C38,-76 34,-46 26,-28 L-26,-28 C-36,-50 -38,-76 -34,-100Z'), J, JS, L); // leather jacket
    c.fillStyle = '#e9f7cf';
    c.fill(sv('M4,-95 L26,-99 L18,-62Z'));
    stroke(c, 'M17,-62 L16,-30', '#c9ccd6', 3.5);
    part(c, sv('M4,-96 L-6,-78 L16,-62 L4,-96Z'), '#4a4557', J, L, 3);
    part(c, sv('M27,-100 L36,-82 L18,-62Z'), '#4a4557', J, L, 3);
    stroke(c, 'M-22,-52 L-8,-54', '#c9ccd6', 3);
    eye(c, 22, -136 + b * 0.4, 11, p);
    eye(c, 46, -136 + b * 0.4, 9, p);
    const a = pos(p.arm),
      [hx, hy, ha] = swing(p.leg, 88, 104, -84);
    const ax = p.leg ? hx : mix(46 + a * 56 + Math.min(0, p.arm) * 50, 52, g),
      ay = p.leg ? hy : mix(-58 - a * 22 + b, -104, g);
    if (p.leg) {
      c.save();
      c.translate(hx, hy);
      c.rotate(ha + 1.2);
      gpu(c, 24, -8, 0.8, p.t);
      c.restore();
    }
    limb(c, [18, -86, p.leg ? hx * 0.5 + 8 : 42, p.leg ? hy * 0.5 - 60 : mix(-62, -84, a), ax, ay], 18, J, L);
    part(c, ov(ax + 5, ay, 13), A, S, L);
  },
};

// ---------- things ----------
function gpu(c, x, y, s, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  part(c, rr(-52, -28, 104, 54, 8), '#3a3e4a', '#22242d', '#0c0d12');
  c.fillStyle = '#86cf34';
  c.fillRect(-46, -22, 92, 5);
  c.fillStyle = '#e4b43a';
  c.fillRect(-36, 26, 60, 8);
  for (const fx of [-24, 24]) {
    c.fillStyle = '#14161c';
    c.fill(ov(fx, 3, 19));
    c.save();
    c.translate(fx, 3);
    c.rotate(t * 0.35);
    c.fillStyle = '#7b8496';
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      c.fill(ov(0, -10, 4, 8, 0.5));
    }
    c.restore();
  }
  c.restore();
}
const things = {
  word(c, s) {
    c.font = '700 21px "Bagel Fat One", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(s.txt).width + 26;
    const q = rr(-w / 2, -18, w, 34, 12);
    c.fillStyle = '#fff';
    c.strokeStyle = '#07362d';
    c.lineWidth = 4;
    c.fill(q);
    c.stroke(q);
    c.fillStyle = '#0b5f4c';
    c.fillText(s.txt, 0, 0);
  },
  banana(c, s) {
    c.rotate(s.k * 0.42);
    part(
      c,
      sv('M-28,-12 C-16,14 14,18 30,-8 C34,-12 28,-18 24,-14 C10,2 -8,0 -22,-18 C-28,-20 -32,-18 -28,-12Z'),
      '#ffd93b',
      '#e8a91a',
      '#5a3a08',
    );
  },
  star(c, s) {
    star4(c, 0, 0, s.r * 1.15, s.col || '#ffcc2f', '#142a5e', s.k * 0.16, 4);
    star4(c, 0, 0, s.r * 0.5, '#fff', null, s.k * 0.16);
  },
  rocket(c, s) {
    c.rotate(Math.atan2(s.vy, s.vx) + (s.vx < 0 ? Math.PI : 0));
    if (s.vx < 0) c.scale(-1, 1);
    rocket(c, s.k);
  },
  weight(c, s) {
    c.rotate(s.k * 0.12);
    c.fillStyle = '#c3c9d4';
    c.strokeStyle = '#20242e';
    c.lineWidth = 4;
    const h = rr(-22, -6, 44, 12, 4);
    c.fill(h);
    c.stroke(h);
    for (const x of [-1, 1]) {
      part(c, rr(x * 26 - 9, -22, 18, 44, 5), '#4c5567', '#2c3240', '#14171e');
      part(c, rr(x * 39 - 6, -15, 12, 30, 4), '#4c5567', '#2c3240', '#14171e');
    }
  },
  llama(c, s) {
    c.translate(0, 34 - Math.abs(Math.sin(s.k * 0.3)) * 10);
    c.scale(s.vx < 0 ? -0.72 : 0.72, 0.72);
    draw.lloyd(c, { t: s.k, walk: s.k * 0.55, arm: 0.25, leg: 0, eye: 'mad', guard: 0, go: 1.4 });
  },
  claw(c, s) {
    c.rotate(Math.PI / 2 + 0.25);
    pincer(c, -20, 0, 0, 4.6, '#f07b43', '#c8512a', '#551a0e');
  },
  wave(c, s) {
    c.scale(Math.sign(s.vx), 1);
    const w = Math.sin(s.k * 0.3) * 5;
    part(
      c,
      new Path2D(
        `M-150,70 C-110,40 -90,-40 -30,-${92 + w} C20,-${120 + w} 74,-86 66,-50 C48,-72 22,-62 20,-34 C18,0 50,44 90,70Z`,
      ),
      '#4fc3f7',
      '#2a7fd6',
      '#0e2a66',
      5,
    );
    stroke(
      c,
      new Path2D(
        `M-34,-${76 + w} C8,-100 44,-84 54,-68 M-60,-20 C-46,-46 -30,-58 -14,-62 M-84,34 C-66,0 -50,-14 -34,-22`,
      ),
      '#fff',
      7,
    );
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#fff';
      c.fill(ov(-20 + i * 24, -96 - ((i * 37 + s.k * 3) % 40), 5));
    }
  },
  tornado(c, s) {
    for (let i = 0; i < 7; i++) {
      const y = 60 - i * 27,
        r = 16 + i * 11,
        x = Math.sin(s.k * 0.22 + i * 0.8) * 9,
        q = ov(x, y, r, 11 + i);
      c.fillStyle = ['#dc2412', '#f9561b', '#ff8412', '#ffae17', '#ffd52e', '#fff', '#fff'][i];
      c.strokeStyle = '#3b0d06';
      c.lineWidth = 4;
      c.fill(q);
      c.stroke(q);
    }
  },
  bsod(c, s) {
    bsod(c, -64, -50, 128, 100);
  },
  gpu(c, s) {
    if (s.g) c.rotate(s.k * 0.07);
    gpu(c, 0, 0, 1, s.k);
  },
};
function rocket(c, t) {
  const f = 26 + Math.sin(t * 1.3) * 8;
  part(c, new Path2D(`M-34,-9 L${-34 - f},0 L-34,9Z`), '#ffd23b', '#ff7a1c', null);
  part(c, sv('M-30,-10 L-46,-24 L-24,-24 L-10,-12Z'), '#ff5346', '#c42d22', '#14151d');
  part(c, sv('M-30,10 L-46,24 L-24,24 L-10,12Z'), '#c42d22', '#c42d22', '#14151d');
  part(c, sv('M-34,-12 L14,-15 C34,-14 44,-6 50,0 C44,6 34,14 14,15 L-34,12Z'), '#fbfbf9', '#c5cad6', '#14151d');
  c.fillStyle = '#62d8e6';
  c.strokeStyle = '#14151d';
  c.lineWidth = 3;
  c.fill(ov(16, -1, 7));
  c.stroke(ov(16, -1, 7));
}
function bsod(c, x, y, w, h) {
  const q = rr(x, y, w, h, 8);
  c.fillStyle = '#1173d8';
  c.strokeStyle = '#0d2c36';
  c.lineWidth = 5;
  c.fill(q);
  c.stroke(q);
  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.font = `700 ${h * 0.4}px Figtree, sans-serif`;
  c.fillText(':(', x + w * 0.1, y + h * 0.46);
  for (let i = 0; i < 3; i++) c.fillRect(x + w * 0.1, y + h * (0.6 + i * 0.11), w * [0.72, 0.6, 0.4][i], h * 0.045);
}

// ---------- who they are ----------
const PETS = {
  pinch: {
    name: 'Pinch',
    kind: 'Crab',
    model: 'Claude',
    lab: 'Anthropic',
    col: '#ffc9a8',
    main: '#f07b43',
    face: [14, -84, 0.62],
    spd: 4.0,
    pow: 1.08,
    tough: 1.1,
    jump: 15.2,
    reach: 6,
    spec: 'Long context',
    specTxt: 'Rolls a very long scroll along the bench.',
    sup: 'Extended thinking',
    supTxt: 'Thinks for a moment, then a giant claw lands.',
    win: 'I could write you a full summary of that fight. But you were there.',
  },
  hexa: {
    name: 'Hexa',
    kind: 'Six-armed octopus',
    model: 'ChatGPT',
    lab: 'OpenAI',
    col: '#b5f0de',
    main: '#21b591',
    face: [4, -84, 0.62],
    spd: 3.9,
    pow: 0.98,
    tough: 1,
    jump: 14.6,
    reach: 7,
    spec: 'Token stream',
    specTxt: 'Fires one word at a time.',
    sup: 'Deep research',
    supTxt: 'Fires a whole report at once.',
    win: 'Great question! The answer was six arms.',
  },
  twins: {
    name: 'Gem and Ini',
    kind: 'Twin monkeys',
    model: 'Gemini',
    lab: 'Google',
    col: '#cfe4ff',
    main: '#62adff',
    face: [2, -108, 0.56],
    spd: 4.2,
    pow: 0.87,
    tough: 0.9,
    jump: 15.6,
    reach: 5,
    spec: 'Nano banana',
    specTxt: 'Throws a banana that flies back.',
    sup: 'Twin stars',
    supTxt: 'Two big stars go out and come back.',
    win: 'We both agree that we won. That is two votes to one.',
  },
  orbit: {
    name: 'Orbit',
    kind: 'Space raccoon',
    model: 'Grok',
    lab: 'xAI',
    col: '#e3e6ee',
    main: '#6b7286',
    face: [3, -98, 0.6],
    spd: 4.4,
    pow: 1.01,
    tough: 0.95,
    jump: 15.4,
    reach: 5,
    spec: 'Rocket ride',
    specTxt: 'Rides a rocket straight at the rival.',
    sup: 'Launch window',
    supTxt: 'Rockets fall from the sky.',
    win: 'I would say sorry, but I was told to be edgy.',
  },
  lloyd: {
    name: 'Lloyd',
    kind: 'Llama',
    model: 'Llama',
    lab: 'Meta',
    col: '#c6dcff',
    main: '#2f7bff',
    face: [28, -122, 0.62],
    spd: 3.8,
    pow: 0.96,
    tough: 0.94,
    jump: 14.4,
    reach: 7,
    spec: 'Open weights',
    specTxt: 'Throws a real gym weight in an arc.',
    sup: 'The herd',
    supTxt: 'Calls more llamas. They do not stop.',
    win: 'My weights are open. You are welcome to try lifting them.',
  },
  fathom: {
    name: 'Fathom',
    kind: 'Whale',
    model: 'DeepSeek',
    lab: 'DeepSeek',
    col: '#ccd3ff',
    main: '#4255e0',
    face: [6, -78, 0.58],
    spd: 3.6,
    pow: 0.94,
    tough: 0.96,
    jump: 13.8,
    reach: 6,
    spec: 'Deep dive',
    specTxt: 'Dives into the bench, comes up under the rival.',
    sup: 'Tidal wave',
    supTxt: 'A wave crosses the whole bench.',
    win: 'And I did it on a much smaller budget.',
  },
  minou: {
    name: 'Minou',
    kind: 'Cat',
    model: 'Le Chat',
    lab: 'Mistral',
    col: '#ffe39a',
    main: '#ff8412',
    face: [5, -100, 0.6],
    spd: 4.6,
    pow: 1.08,
    tough: 1.08,
    jump: 16.2,
    reach: 6,
    spec: 'Cold wind',
    specTxt: 'Pushes the rival away and blows shots back.',
    sup: 'Tornado',
    supTxt: 'A slow tornado that hits many times.',
    win: 'Too windy for you? C’est la vie.',
  },
  wingman: {
    name: 'Wingman',
    kind: 'Pilot duck',
    model: 'Copilot',
    lab: 'Microsoft',
    col: '#b7ecec',
    main: '#19a9ac',
    face: [14, -98, 0.6],
    spd: 4.2,
    pow: 1.09,
    tough: 1.06,
    jump: 15.8,
    reach: 6,
    spec: 'Dive bomb',
    specTxt: 'Flies up, then drops onto the rival.',
    sup: 'Blue screen',
    supTxt: 'Freezes the rival. Then you hit for free.',
    win: 'It looks like you are trying to win. Would you like help?',
  },
  cuda: {
    name: 'Barra Cuda',
    kind: 'Fish in a leather jacket',
    model: 'The chips',
    lab: 'Nvidia',
    col: '#d9f2b4',
    main: '#86cf34',
    face: [16, -122, 0.54],
    spd: 3.7,
    pow: 0.98,
    tough: 1,
    jump: 14,
    reach: 9,
    boss: 1,
    spec: 'Graphics card',
    specTxt: 'Throws a full-size graphics card.',
    sup: 'Allocation',
    supTxt: 'Graphics cards fall from the sky.',
    win: 'Everybody on this bench buys from me anyway.',
  },
};
const ROSTER = Object.keys(PETS).filter(k => !PETS[k].boss);
