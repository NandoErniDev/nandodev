'use strict';
/* The initials are sampled from a rendered glyph and drawn as a metallic
   point cloud. The same points scatter outward as the page scrolls. */
function createMonogram(canvas, makeLayer) {
  const ctx = canvas.getContext('2d');
  const sprite = makeLayer(64, 64);
  (function paintSprite() {
    const s = sprite.getContext('2d');
    const g = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.26, 'rgba(248,250,252,0.96)');
    g.addColorStop(0.58, 'rgba(214,222,230,0.34)');
    g.addColorStop(1, 'rgba(198,208,218,0)');
    s.fillStyle = g;
    s.fillRect(0, 0, 64, 64);
  })();

  const GLYPH = 'NE';
  const EM = 420;
  const STACK = '600 ' + EM + 'px "Instrument Sans", Helvetica, Arial, sans-serif';
  let points = [];
  let gw = 1;
  let gh = 1;
  let w = 0;
  let h = 0;
  let dpr = 1;

  function build() {
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = STACK;
    const pad = Math.round(EM * 0.14);
    const oc = document.createElement('canvas');
    oc.width = Math.ceil(probe.measureText(GLYPH).width) + pad * 2;
    oc.height = Math.ceil(EM * 1.18) + pad * 2;
    const octx = oc.getContext('2d');
    octx.font = STACK;
    octx.fillStyle = '#fff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText(GLYPH, oc.width / 2, oc.height / 2);

    const data = octx.getImageData(0, 0, oc.width, oc.height).data;
    gw = oc.width / EM;
    gh = oc.height / EM;
    points = [];
    const step = 3;
    for (let y = 0; y < oc.height; y += step) {
      for (let x = 0; x < oc.width; x += step) {
        const alpha = data[(y * oc.width + x) * 4 + 3] / 255;
        if (alpha < 0.42) continue;
        if (Math.random() > 0.38) continue;
        const nx = (x + (Math.random() - 0.5) * step - oc.width / 2) / EM;
        const ny = (y + (Math.random() - 0.5) * step - oc.height / 2) / EM;
        const angle = Math.atan2(ny, nx) + (Math.random() - 0.5) * 0.9;
        const light = Math.exp(-Math.pow(nx * 0.55 + ny * 0.9 + 0.05, 2) / 0.3);
        points.push({
          x: nx,
          y: ny,
          v: 0.28 + 0.6 * light + Math.random() * 0.22,
          s: 0.0026 + Math.pow(Math.random(), 3) * 0.0104,
          dx: Math.cos(angle),
          dy: Math.sin(angle),
          d: 0.3 + Math.random() * 1.5,
          ph: Math.random() * Math.PI * 2
        });
      }
    }
    if (!points.length) points.push({ x: 0, y: 0, v: 0.4, s: 0.006, dx: 0, dy: 0, d: 1, ph: 0 });
  }

  function resize(nextW, nextH, nextDpr) {
    w = nextW;
    h = nextH;
    dpr = nextDpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    if (!points.length) build();
  }

  function draw(progress, elapsed, px, py) {
    if (!w || !h || !points.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const p = Math.min(1, Math.max(0, progress || 0));
    const fit = Math.min((w * 0.94) / gw, (h * 0.96) / gh);
    const scale = fit * (1 - 0.24 * p);
    const narrow = w < 700;
    const cx = w / 2 + (px || 0) * (narrow ? 9 : 22);
    const cy = h / 2 + (py || 0) * (narrow ? 7 : 16) - p * h * 0.14;
    const spread = p * p;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const flicker = 0.86 + 0.14 * Math.sin(elapsed * 1.4 + pt.ph);
      const alpha = Math.min(1, pt.v * flicker * (1 - 0.72 * p));
      if (alpha <= 0.008) continue;
      const size = Math.max(1, pt.s * scale * 2.2);
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        sprite,
        cx + (pt.x + pt.dx * pt.d * spread * 1.5) * scale - size / 2,
        cy + (pt.y + pt.dy * pt.d * spread * 1.5) * scale - size / 2,
        size,
        size
      );
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function rebuild() {
    build();
  }

  return { resize: resize, draw: draw, rebuild: rebuild };
}
