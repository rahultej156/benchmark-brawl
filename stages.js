// Three places to fight, each with a different bench.
// far() and mid() are painted once per window size; bench() is painted every frame in game units.

function rng(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function vgrad(c, y0, y1, a, b) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

function planks(c, cols, x0, x1, dark) {
  // top of the bench, seen slightly from above, then the front edge
  const ys = [-30, -10, 14, 42];
  for (let i = 0; i < 3; i++) {
    c.fillStyle = cols[i];
    c.fillRect(x0, ys[i], x1 - x0, ys[i + 1] - ys[i] - 3);
    c.fillStyle = dark;
    c.fillRect(x0, ys[i + 1] - 3, x1 - x0, 3);
  }
  c.fillStyle = cols[3];
  c.fillRect(x0, 42, x1 - x0, 30);
  c.fillStyle = dark;
  c.fillRect(x0, 70, x1 - x0, 5);
}
function grain(c, x0, x1, col, seed) {
  const r = rng(seed);
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 46; i++) {
    const x = x0 + r() * (x1 - x0),
      y = [-24, -18, -4, 4, 20, 28, 35, 50, 60][i % 9],
      w = 30 + r() * 90;
    c.moveTo(x, y);
    c.lineTo(Math.min(x + w, x1 - 6), y);
  }
  c.stroke();
}

const STAGES = {
  park: {
    name: 'Park bench',
    paint: '#c5301f',
    deep: '#8f1d11',
    leaf: 1,
    far(c, w, h, g) {
      const u = h / 700;
      c.fillStyle = vgrad(c, 0, g, '#1fa3b8', '#bdeadf');
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff3b8';
      c.fill(ov(w * 0.7, g * 0.4, 62 * u));
      c.fillStyle = 'rgba(255,255,255,.75)';
      for (const [x, y, s] of [
        [0.12, 0.2, 1],
        [0.44, 0.12, 0.7],
        [0.88, 0.24, 1.1],
      ]) {
        c.save();
        c.translate(w * x, g * y);
        c.scale(s * u, s * u);
        for (const [a, b, r] of [
          [-50, 6, 24],
          [-18, -8, 36],
          [24, -2, 30],
          [56, 8, 20],
        ])
          c.fill(ov(a, b, r));
        c.fill(rr(-72, 6, 148, 22, 11));
        c.restore();
      }
      const r = rng(7);
      c.fillStyle = '#7cc9c4';
      let x = 0; // far city
      while (x < w) {
        const bw = (26 + r() * 46) * u,
          bh = (50 + r() * 150) * u;
        c.fillRect(x, g - 70 * u - bh, bw, bh + 80 * u);
        x += bw + r() * 14 * u;
      }
      c.fillStyle = '#e9a93a';
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, g - 70 * u);
      for (let i = 0; i <= 12; i++)
        c.quadraticCurveTo((w * (i - 0.5)) / 12, g - (i % 2 ? 150 : 104) * u, (w * i) / 12, g - (i % 2 ? 96 : 84) * u);
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = '#58b7bf';
      c.fillRect(0, g - 62 * u, w, 30 * u);
      c.fillStyle = '#c9f1e6';
      for (let i = 0; i < 26; i++) c.fillRect(r() * w, g - (58 - r() * 22) * u, (20 + r() * 60) * u, 2.5 * u);
      c.fillStyle = '#d99a2a';
      c.fillRect(0, g - 34 * u, w, h);
    },
    mid(c, w, h, g) {
      const u = h / 700,
        r = rng(21);
      const tree = (x, s) => {
        c.save();
        c.translate(x, g + 30 * u);
        c.scale(s * u, s * u);
        c.fillStyle = '#5c3a2a';
        c.fill(sv('M-22,0 C-10,-60 -14,-150 -10,-230 L14,-230 C14,-150 14,-60 30,0Z'));
        c.fillStyle = '#40261a';
        c.fill(sv('M8,0 C12,-60 6,-150 8,-230 L14,-230 C14,-150 14,-60 30,0Z'));
        stroke(c, 'M2,-190 C30,-220 60,-230 84,-262 M0,-170 C-30,-200 -50,-214 -76,-240', '#5c3a2a', 11);
        for (const [col, dx, dy] of [
          ['#d98c12', 10, 16],
          ['#f7b41c', 0, 0],
          ['#ffd34a', -16, -20],
        ]) {
          c.fillStyle = col;
          for (const [a, b, q] of [
            [-96, -250, 62],
            [-40, -320, 80],
            [44, -330, 84],
            [104, -264, 66],
            [4, -250, 82],
          ])
            c.fill(ov(a + dx, b + dy, q * (dx < 0 ? 0.72 : 1), q * (dx < 0 ? 0.62 : 0.9)));
        }
        c.restore();
      };
      tree(w * 0.06, 1.35);
      tree(w * 0.36, 0.92);
      tree(w * 0.66, 1.05);
      tree(w * 0.97, 1.45);
      const lx = w * 0.5;
      c.fillStyle = '#123c42';
      c.fillRect(lx - 4 * u, g - 300 * u, 8 * u, 330 * u);
      c.fill(rr(lx - 12 * u, g + 0 * u, 24 * u, 30 * u, 4));
      c.fillStyle = '#fff6cf';
      c.fill(ov(lx, g - 316 * u, 21 * u));
      c.fillStyle = '#123c42';
      c.fill(rr(lx - 16 * u, g - 342 * u, 32 * u, 8 * u, 4));
      c.fill(rr(lx - 14 * u, g - 300 * u, 28 * u, 7 * u, 3));
      c.fillStyle = '#c17f1b';
      c.fillRect(0, g + 24 * u, w, h);
      c.fillStyle = '#ffd34a';
      for (let i = 0; i < 130; i++) c.fill(ov(r() * w, g + (28 + r() * 130) * u, (4 + r() * 5) * u, 3 * u, r() * 3));
    },
    bench(c, W) {
      // paper coffee cup, for scale
      c.save();
      c.translate(150, -24);
      part(c, sv('M-46,0 L-58,-150 L58,-150 L46,0Z'), '#fff', '#d5dfe0', '#123c42', 5);
      c.fillStyle = '#19a9ac';
      c.fill(sv('M-50,-44 L-55,-106 L55,-106 L50,-44Z'));
      part(c, rr(-66, -170, 132, 24, 9), '#123c42', '#0b282d', '#0b282d');
      c.restore();
      planks(c, ['#e2493a', '#d93f30', '#cf3727', '#a92516'], -40, W + 40, '#6d140b');
      grain(c, -40, W + 40, 'rgba(255,190,170,.28)', 5);
      for (const x of [40, W / 2, W - 40])
        for (const y of [-20, 2, 28]) {
          c.fillStyle = '#6d140b';
          c.fill(ov(x, y, 5, 3.6));
          c.fillStyle = '#ffb9a8';
          c.fill(ov(x - 1, y - 1, 2));
        }
      c.fillStyle = '#6d140b';
      c.font = '26px "Bagel Fat One", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.save();
      c.translate(W * 0.62, 57);
      c.rotate(-0.02);
      c.fillText('AGI soon', 0, 0);
      c.restore();
      for (const s of [0, 1]) {
        c.save();
        c.translate(s ? W + 24 : -24, 0);
        c.scale(s ? -1 : 1, 1);
        c.lineCap = 'round';
        for (const [col, lw] of [
          ['#0a2529', 24],
          ['#1c5560', 14],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.stroke(sv('M-6,150 L-6,-70 C-6,-120 60,-126 62,-92 C62,-66 28,-66 30,-86'));
        }
        c.restore();
      }
      for (const x of [260, W - 260]) {
        c.fillStyle = '#0a2529';
        c.fillRect(x - 12, 75, 24, 160);
      }
    },
  },
  shop: {
    name: 'Workbench',
    paint: '#8f4d1c',
    deep: '#5c2d0c',
    far(c, w, h, g) {
      const u = h / 700;
      c.fillStyle = vgrad(c, 0, g, '#0f5a57', '#17807a');
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,30,34,.4)';
      const d = 34 * u;
      for (let y = d / 2; y < g; y += d) for (let x = d / 2; x < w; x += d) c.fill(ov(x, y, 3.2 * u));
    },
    mid(c, w, h, g) {
      const u = h / 700,
        S = '#0a3b3a',
        M = '#cfd8d6',
        H = '#e8553a';
      const put = (x, y, s, f) => {
        c.save();
        c.translate(w * x, g * y);
        c.scale(s * u, s * u);
        c.save();
        c.translate(9, 11);
        f(1);
        c.restore();
        f(0);
        c.restore();
      };
      const P = (q, col, sh) => {
        c.fillStyle = sh ? S : col;
        c.fill(q);
      };
      put(0.08, 0.42, 1.25, s => {
        P(rr(-9, -40, 18, 170, 8), '#f0b429', s);
        P(sv('M-60,-84 L46,-84 C62,-78 70,-62 72,-46 L46,-52 L46,-36 L-60,-36Z'), M, s);
      }); // hammer
      put(0.26, 0.4, 1.2, s => {
        P(
          sv(
            'M-14,-60 C-44,-72 -44,-116 -18,-126 L-18,-98 L0,-88 L18,-98 L18,-126 C44,-116 44,-72 14,-60 L14,70 C44,82 44,126 18,136 L18,108 L0,98 L-18,108 L-18,136 C-44,126 -44,82 -14,70Z',
          ),
          M,
          s,
        );
      }); // spanner
      put(0.5, 0.36, 1.3, s => {
        const q = new Path2D('M-120,-26 L96,-26 L96,30');
        let x = 96;
        while (x > -120) {
          q.lineTo(x - 8, 40);
          q.lineTo(x - 16, 30);
          x -= 16;
        }
        q.closePath();
        P(q, M, s);
        P(sv('M92,-40 L150,-40 C176,-30 176,40 150,48 L92,42Z'), H, s);
        if (!s) {
          c.fillStyle = '#17807a';
          c.fill(ov(130, 4, 16, 22));
        }
      }); // saw
      put(0.76, 0.4, 1.15, s => {
        P(rr(-14, -110, 28, 90, 12), H, s);
        P(rr(-6, -24, 12, 130, 3), M, s);
        P(sv('M-6,104 L6,104 L10,124 L-10,124Z'), M, s);
      }); // screwdriver
      put(0.92, 0.4, 1.2, s => {
        P(sv('M-54,90 A62,62 0 1 1 54,90 L36,72 A38,38 0 1 0 -36,72Z'), '#f0b429', s);
      }); // tape
      c.fillStyle = '#0a3b3a';
      c.fillRect(0, g - 26 * u, w, h);
      for (const [x, W2, H2, col] of [
        [0.02, 90, 74, '#e8553a'],
        [0.17, 60, 110, '#f0b429'],
        [0.36, 120, 56, '#cfd8d6'],
        [0.63, 74, 96, '#e8553a'],
        [0.84, 130, 64, '#f0b429'],
      ]) {
        c.save();
        c.translate(w * x, g - 22 * u);
        c.scale(u, u);
        part(c, rr(0, -H2, W2, H2 + 6, 8), col, 'rgba(0,0,0,.25)', '#082c2c');
        c.fillStyle = '#fff';
        c.fill(rr(12, -H2 + 16, W2 - 24, H2 * 0.34, 4));
        c.restore();
      }
    },
    bench(c, W, t) {
      planks(c, ['#d08a48', '#c67d3b', '#bb7030', '#8f4d1c'], -40, W + 40, '#5c2d0c');
      grain(c, -40, W + 40, 'rgba(92,45,12,.35)', 11);
      c.fillStyle = '#ffe9b0';
      c.fillRect(300, 45, 600, 22);
      c.fillStyle = '#5c2d0c';
      c.font = '700 13px Figtree, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i <= 40; i++) c.fillRect(306 + i * 14.6, 45, 2, i % 5 ? 7 : 12);
      for (let i = 1; i < 8; i++) c.fillText(i * 10, 307 + i * 73, 62);
      for (const s of [0, 1]) {
        c.save();
        c.translate(s ? W + 6 : -6, 0);
        c.scale(s ? -1 : 1, 1);
        part(c, rr(-60, -86, 58, 130, 8), '#3f6f9c', '#274a6d', '#10263a', 5);
        part(c, rr(-6, -86, 24, 74, 5), '#cfd8d6', '#96a5a6', '#10263a', 5);
        part(c, rr(-90, -40, 40, 14, 6), '#cfd8d6', '#96a5a6', '#10263a', 4);
        c.restore();
      }
      const a = Math.sin(t * 0.02) * 0.05;
      c.save();
      c.translate(W / 2, -760);
      c.rotate(a); // hanging lamp
      c.strokeStyle = '#082c2c';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 380);
      c.stroke();
      c.fillStyle = 'rgba(255,226,140,.13)';
      c.fill(sv('M-60,420 L60,420 L420,790 L-420,790Z'));
      part(
        c,
        sv('M-18,376 L18,376 C24,398 70,404 78,430 L-78,430 C-70,404 -24,398 -18,376Z'),
        '#e8553a',
        '#b43720',
        '#082c2c',
        5,
      );
      c.fillStyle = '#fff3c4';
      c.fill(ov(0, 432, 26, 12));
      c.restore();
      for (const x of [220, W - 220]) {
        c.fillStyle = '#5c2d0c';
        c.fillRect(x - 26, 75, 52, 160);
      }
    },
  },
  bus: {
    name: 'Bus stop',
    paint: '#1d6a80',
    deep: '#0f4454',
    rain: 1,
    far(c, w, h, g) {
      const u = h / 700,
        r = rng(33);
      c.fillStyle = vgrad(c, 0, g, '#8e2f4e', '#ff9a62');
      c.fillRect(0, 0, w, h);
      for (const [col, base, hh] of [
        ['#b4425a', 40, 300],
        ['#7a2747', 20, 210],
      ]) {
        let x = -10;
        while (x < w) {
          const bw = (54 + r() * 70) * u,
            bh = (90 + r() * hh) * u;
          c.fillStyle = col;
          c.fillRect(x, g - base * u - bh, bw, bh + 200 * u);
          c.fillStyle = '#ffd98a';
          for (let yy = g - base * u - bh + 14 * u; yy < g - 60 * u; yy += 22 * u)
            for (let xx = x + 9 * u; xx < x + bw - 12 * u; xx += 17 * u)
              if (r() > 0.58) c.fillRect(xx, yy, 8 * u, 11 * u);
          x += bw + 3 * u;
        }
      }
      c.fillStyle = '#4b1a35';
      c.fillRect(0, g - 34 * u, w, h);
    },
    mid(c, w, h, g) {
      const u = h / 700; // the shelter
      const x0 = w * 0.16,
        x1 = w * 0.84,
        top = g - 400 * u;
      c.fillStyle = 'rgba(190,240,255,.16)';
      c.fillRect(x0, top, x1 - x0, 400 * u);
      c.fillStyle = 'rgba(255,255,255,.16)';
      for (const k of [0.1, 0.16, 0.52, 0.74]) {
        c.beginPath();
        const X = mix(x0, x1, k);
        c.moveTo(X, top);
        c.lineTo(X + 44 * u, top);
        c.lineTo(X - 90 * u, g);
        c.lineTo(X - 134 * u, g);
        c.fill();
      }
      c.fillStyle = '#10333f';
      for (const X of [x0, mix(x0, x1, 0.5), x1]) c.fillRect(X - 6 * u, top, 12 * u, 470 * u);
      c.fillStyle = '#ffcb2e';
      c.fill(rr(x0 - 60 * u, top - 34 * u, x1 - x0 + 120 * u, 40 * u, 10));
      c.fillStyle = '#10333f';
      c.fillRect(x0 - 60 * u, top + 0 * u, x1 - x0 + 120 * u, 7 * u);
      c.font = `${24 * u}px "Bagel Fat One", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Next model in 2 weeks', (x0 + x1) / 2, top - 15 * u);
      const px = mix(x0, x1, 0.72),
        py = top + 60 * u;
      c.fillStyle = '#10333f';
      c.fill(rr(px - 8 * u, py - 8 * u, 166 * u, 246 * u, 8));
      c.fillStyle = '#fff';
      c.fillRect(px, py, 150 * u, 230 * u);
      c.fillStyle = '#e8553a';
      c.fill(ov(px + 75 * u, py + 92 * u, 52 * u));
      c.fillStyle = '#10333f';
      c.font = `${19 * u}px "Bagel Fat One", sans-serif`;
      c.fillText('Lost:', px + 75 * u, py + 172 * u);
      c.fillText('one GPU', px + 75 * u, py + 198 * u);
      c.save();
      c.translate(px + 75 * u, py + 92 * u);
      c.scale(0.62 * u, 0.62 * u);
      gpu(c, 0, 0, 1, 3);
      c.restore();
      c.fillStyle = '#2c1226';
      c.fillRect(0, g + 40 * u, w, h);
    },
    bench(c, W) {
      planks(c, ['#5fb3c4', '#4fa5b8', '#3f95a9', '#1d6a80'], -40, W + 40, '#0b3442');
      c.fillStyle = 'rgba(11,52,66,.5)';
      for (let x = -20; x < W + 30; x += 26) for (const y of [-21, 1, 27]) c.fill(ov(x, y, 5, 3.2));
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (const [x, w] of [
        [180, 120],
        [520, 200],
        [900, 90],
      ])
        c.fill(ov(x, 6, w / 2, 5));
      for (const s of [0, 1]) {
        c.save();
        c.translate(s ? W + 24 : -24, 0);
        c.scale(s ? -1 : 1, 1);
        for (const [col, lw] of [
          ['#0b3442', 26],
          ['#ffcb2e', 15],
        ]) {
          c.lineCap = c.lineJoin = 'round';
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.stroke(sv('M-6,150 L-6,-90 L52,-90 L52,-34'));
        }
        c.restore();
      }
      for (const x of [240, W - 240]) {
        c.fillStyle = '#0b3442';
        c.fillRect(x - 14, 75, 28, 160);
      }
    },
  },
};
