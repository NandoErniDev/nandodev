'use strict';
/* A monumental initial rebuilt as brushed metal: a fine point cloud sampled
   from the glyph, with depth, a lit bevel, a darker cast face, specular
   clusters and a starfield of ambient dust. The grains sit in 3D, so the mark
   tilts with the pointer and dissolves as the page scrolls. */
function createMonogram(canvas, makeLayer) {
  const ctx = canvas.getContext('2d');
  const sprite = makeLayer(64, 64);
  (function paintSprite() {
    const s = sprite.getContext('2d');
    const g = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0.0, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.22, 'rgba(250,252,255,0.5)');
    g.addColorStop(0.45, 'rgba(236,242,248,0.22)');
    g.addColorStop(0.7, 'rgba(214,222,232,0.07)');
    g.addColorStop(0.88, 'rgba(200,210,220,0.02)');
    g.addColorStop(1.0, 'rgba(196,206,218,0)');
    s.fillStyle = g;
    s.beginPath();
    s.arc(32, 32, 32, 0, Math.PI * 2);
    s.fill();
  })();

  const GLYPH = 'N';
  const EM = 760;
  const STACK = '600 ' + EM + 'px "Instrument Sans", Helvetica, Arial, sans-serif';
  const BANDS = 22;
  const LIGHT_X = -0.56;
  const LIGHT_Y = -0.83;
  const DUST_COUNT = 1800;

  let bands = [];
  let flares = [];
  let dust = [];
  let ink = { x0: -0.4, x1: 0.4, y0: -0.4, y1: 0.4, w: 0.8, h: 0.8, cx: 0, cy: 0 };
  let dustLayer = null;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let built = false;

  let seed = 17420913;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const hotspots = [
    [-0.17, -0.2],
    [0.08, -0.1],
    [-0.04, 0.17],
    [0.16, 0.02],
    [-0.2, 0.3],
    [0.02, -0.32]
  ];

  // Shared scratch for the 3D projector: no allocation per grain.
  const point = { x: 0, y: 0, size: 0 };

  function project(g, view, scale, cx, cy, spread) {
    const X = g.x + g.ax * g.sp * spread * 0.16;
    const Y = g.y + g.ay * g.sp * spread * 0.16;
    const Z = g.z - spread * 0.02;
    const X1 = X * view.cy + Z * view.sy;
    const Z1 = -X * view.sy + Z * view.cy;
    const Y1 = Y * view.cp - Z1 * view.sp;
    const Z2 = Y * view.sp + Z1 * view.cp;
    const persp = view.f / (view.f - Z2);
    point.x = cx + X1 * scale * persp;
    point.y = cy + Y1 * scale * persp;
    point.size = g.s * scale * persp;
  }

  function build() {
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = STACK;
    const pad = Math.round(EM * 0.2);
    const oc = document.createElement('canvas');
    oc.width = Math.ceil(probe.measureText(GLYPH).width) + pad * 2;
    oc.height = Math.ceil(EM * 1.26) + pad * 2;
    const octx = oc.getContext('2d');
    octx.font = STACK;
    octx.fillStyle = '#fff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText(GLYPH, oc.width / 2, oc.height / 2);

    const W = oc.width;
    const H = oc.height;
    const data = octx.getImageData(0, 0, W, H).data;
    const alphaAt = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return 0;
      return data[(y * W + x) * 4 + 3] / 255;
    };

    const halfX = W / 2;
    const halfY = H / 2;

    let minX = W;
    let maxX = 0;
    let minY = H;
    let maxY = 0;
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        if (alphaAt(x, y) < 0.5) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (maxX <= minX || maxY <= minY) {
      minX = 0;
      maxX = W;
      minY = 0;
      maxY = H;
    }
    ink = {
      x0: (minX - halfX) / EM,
      x1: (maxX - halfX) / EM,
      y0: (minY - halfY) / EM,
      y1: (maxY - halfY) / EM,
      cx: (minX + maxX) / 2 / EM - halfX / EM,
      cy: (minY + maxY) / 2 / EM - halfY / EM
    };
    ink.w = ink.x1 - ink.x0;
    ink.h = ink.y1 - ink.y0;

    bands = [];
    for (let b = 0; b < BANDS; b++) bands.push([]);

    const EX = 0.05;
    const EY = 0.044;
    const step = 3;
    const keep = 0.38;

    const add = (g) => {
      const band = Math.max(0, Math.min(BANDS - 1, Math.round(g.v * (BANDS - 1))));
      bands[band].push(g);
    };

    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        if (alphaAt(x, y) < 0.5) continue;
        if (rand() > keep) continue;

        const nx = (x + (rand() - 0.5) * step - halfX) / EM;
        const ny = (y + (rand() - 0.5) * step - halfY) / EM;

        // Broad key light from the upper left, crossed by brushed streaks.
        const light = Math.exp(-Math.pow(nx * 0.6 + ny * 0.9 + 0.05, 2) / 0.3);
        const brush = 0.82 + 0.18 * Math.cos(nx * 34 + ny * 3.8);

        let rim = 0;
        let rimX = 0;
        let rimY = 0;
        const dirs = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
        for (let i = 0; i < dirs.length; i++) {
          const dx = dirs[i][0];
          const dy = dirs[i][1];
          if (alphaAt(x + dx * 5, y + dy * 5) < 0.34) {
            rimX = dx;
            rimY = dy;
            rim = Math.max(0, -(dx * LIGHT_X + dy * LIGHT_Y));
            break;
          }
        }

        // Specular pools sit where the metal catches the light.
        let spec = 0;
        for (let i = 0; i < hotspots.length; i++) {
          const ddx = nx - hotspots[i][0];
          const ddy = ny - hotspots[i][1];
          spec = Math.max(spec, Math.exp(-(ddx * ddx + ddy * ddy) / 0.0035));
        }

        const base = (0.09 + 0.7 * light) * brush + 0.58 * rim + 0.9 * spec * (0.35 + rand() * 0.65);
        // Soft, dim grains that accumulate into mid-tone metal instead of
        // reading as isolated white dots.
        const value = Math.min(1, Math.max(0.03, base + rand() * 0.12)) * 0.72;
        const size = (0.0016 + Math.pow(rand(), 2.2) * 0.0042) * (0.8 + 0.95 * light);
        const angle = Math.atan2(ny - ink.cy, nx - ink.cx) + (rand() - 0.5) * 1.4;
        const speed = 0.3 + rand() * 1.1;

        add({
          x: nx,
          y: ny,
          z: (rand() - 0.5) * 0.026 + (rim ? 0.008 : 0),
          v: value,
          s: size,
          ax: Math.cos(angle),
          ay: Math.sin(angle),
          sp: speed
        });

        if (rim > 0 && rand() < 0.85) {
          const k = 0.3 + rand() * 0.7;
          add({
            x: nx + EX * k + rimX * (0.004 + rand() * 0.011),
            y: ny + EY * k + rimY * (0.004 + rand() * 0.011),
            z: -0.04 - rand() * 0.05,
            v: value * (0.3 + rand() * 0.24),
            s: size * (0.7 + rand() * 0.45),
            ax: Math.cos(angle),
            ay: Math.sin(angle),
            sp: speed * 0.75
          });
        }
      }
    }

    // Flares: the tight, hot highlights that make the metal read.
    flares = [];
    for (let h = 0; h < hotspots.length; h++) {
      const hx = hotspots[h][0];
      const hy = hotspots[h][1];
      const count = 170 + Math.round(rand() * 90);
      for (let i = 0; i < count; i++) {
        const spread = 0.012 + rand() * 0.04;
        const gx = hx + (rand() + rand() - 1) * spread;
        const gy = hy + (rand() + rand() - 1) * spread;
        const px = Math.round(halfX + gx * EM);
        const py = Math.round(halfY + gy * EM);
        if (alphaAt(px, py) < 0.55) continue;
        const angle = Math.atan2(gy - ink.cy, gx - ink.cx) + (rand() - 0.5) * 1.4;
        flares.push({
          x: gx,
          y: gy,
          z: (rand() - 0.5) * 0.03,
          v: 0.8 + rand() * 0.2,
          s: 0.0016 + Math.pow(rand(), 1.6) * 0.0044,
          ax: Math.cos(angle),
          ay: Math.sin(angle),
          sp: 0.3 + rand() * 0.9
        });
      }
    }

    // Ambient dust: mostly gathered around the mark, with a thin veil across
    // the rest of the screen.
    dust = [];
    for (let i = 0; i < DUST_COUNT; i++) {
      const bright = rand() > 0.978;
      let dx;
      let dy;
      if (rand() < 0.62) {
        const angle = rand() * Math.PI * 2;
        const radius = Math.pow(rand(), 0.7) * 0.42;
        dx = ink.cx + Math.cos(angle) * radius * 0.92;
        dy = ink.cy + Math.sin(angle) * radius;
      } else {
        dx = rand() - 0.5;
        dy = rand() - 0.5;
      }
      dust.push({
        x: dx + 0.5,
        y: dy + 0.5,
        v: bright ? 0.5 + rand() * 0.4 : 0.06 + rand() * 0.24,
        r: bright ? 1.5 + rand() * 1.7 : 0.5 + rand() * 1.1
      });
    }

    built = true;
  }

  // The dust is static, so it is painted once per size into its own layer and
  // then composited with a single draw per frame.
  function bakeDust() {
    if (!built || !w || !h) return;
    dustLayer = makeLayer(Math.round(w * dpr), Math.round(h * dpr));
    const dctx = dustLayer.getContext('2d');
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.clearRect(0, 0, w, h);
    dctx.globalCompositeOperation = 'lighter';
    const zoom = w < 700 ? 1 : 1.15;
    for (let i = 0; i < dust.length; i++) {
      const g = dust[i];
      const size = g.r * zoom;
      dctx.globalAlpha = Math.min(1, g.v);
      dctx.drawImage(sprite, g.x * w - size / 2, g.y * h - size / 2, size, size);
    }
    dctx.globalAlpha = 1;
    dctx.globalCompositeOperation = 'source-over';
  }

  function resize(nextW, nextH, nextDpr) {
    w = nextW;
    h = nextH;
    dpr = nextDpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    if (!built) build();
    bakeDust();
  }

  function draw(progress, elapsed, px, py) {
    if (!w || !h || !built) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    const p = Math.min(1, Math.max(0, progress || 0));

    if (dustLayer) {
      // The dust carries the transition, so it keeps its brightness as the
      // metal dissolves; only the faintest breathing pulse is left.
      ctx.globalAlpha = 0.92 + 0.08 * Math.sin(elapsed * 0.9);
      ctx.drawImage(dustLayer, 0, 0, w, h);
    }

    const fade = Math.max(0, 1 - p * 2.2);
    if (fade <= 0.002) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      return;
    }

    const narrow = w < 700;
    const maxW = (narrow ? 0.84 : 0.44) * w;
    const fit = narrow ? 0.6 : 0.68;
    const scale = Math.min((h * fit) / ink.h, maxW / ink.w) * (1 + 0.1 * p);
    const cx = w / 2 - ink.cx * scale + (px || 0) * (narrow ? 6 : 14);
    const cy = h / 2 - ink.cy * scale + (py || 0) * (narrow ? 4 : 10) - p * h * 0.16;

    const yaw = (px || 0) * 0.2 + p * 0.4;
    const pitch = -(py || 0) * 0.13 - p * 0.05;
    const view = {
      cy: Math.cos(yaw),
      sy: Math.sin(yaw),
      cp: Math.cos(pitch),
      sp: Math.sin(pitch),
      f: 2.9
    };
    const spread = p * p;
    const shimmer = 0.94 + 0.06 * Math.sin(elapsed * 0.8);

    for (let b = 0; b < BANDS; b++) {
      const list = bands[b];
      if (!list.length) continue;
      ctx.globalAlpha = Math.min(1, Math.pow((b + 0.8) / BANDS, 0.8) * fade * shimmer);
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        project(g, view, scale, cx, cy, spread);
        const size = Math.max(0.7, point.size);
        ctx.drawImage(sprite, point.x - size / 2, point.y - size / 2, size, size);
      }
    }

    // A cheap bloom: the hottest grains spill a soft halo over their
    // neighbours, which is what makes the metal glow instead of sparkle.
    const bloomFrom = Math.floor(BANDS * 0.68);
    for (let b = bloomFrom; b < BANDS; b++) {
      const list = bands[b];
      if (!list.length) continue;
      ctx.globalAlpha = 0.07 * fade;
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        project(g, view, scale, cx, cy, spread);
        const halo = point.size * 3.6;
        ctx.drawImage(sprite, point.x - halo / 2, point.y - halo / 2, halo, halo);
      }
    }

    // Bloom on top of the hot grains.
    for (let i = 0; i < flares.length; i++) {
      const g = flares[i];
      project(g, view, scale, cx, cy, spread);
      ctx.globalAlpha = Math.min(1, g.v * fade * 0.9);
      ctx.drawImage(sprite, point.x - point.size / 2, point.y - point.size / 2, point.size, point.size);
      const halo = point.size * 3.4;
      ctx.globalAlpha = Math.min(1, g.v * fade * 0.16);
      ctx.drawImage(sprite, point.x - halo / 2, point.y - halo / 2, halo, halo);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function rebuild() {
    build();
    bakeDust();
  }

  return { resize: resize, draw: draw, rebuild: rebuild };
}
