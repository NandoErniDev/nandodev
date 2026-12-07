'use strict';
(() => {
  const SPACE = 1440;
  const META = {
    lens: { bg: ['#122232', '#07080a'], accent: '#9db4cc', ink: '#eef4fa', gx: 0.3, gy: 0.14, glow: 0.3, dark: true },
    sbb: { bg: ['#f1ece4', '#cfc7bb'], accent: '#d8b487', ink: '#20242a', gx: 0.75, gy: 0.12, glow: 0.22, dark: false },
    voci: { bg: ['#0e211a', '#07090a'], accent: '#a9c9b8', ink: '#eef4fa', gx: 0.22, gy: 0.16, glow: 0.26, dark: true },
    flow: { bg: ['#1a1728', '#08090a'], accent: '#b3a9d4', ink: '#eef4fa', gx: 0.26, gy: 0.12, glow: 0.26, dark: true },
    palette: { bg: ['#f4eef0', '#d8cdd1'], accent: '#d4a8b8', ink: '#1a1114', gx: 0.24, gy: 0.14, glow: 0.26, dark: false },
    regex: { bg: ['#1c1e10', '#08090a'], accent: '#c4c78f', ink: '#eef4fa', gx: 0.3, gy: 0.1, glow: 0.22, dark: true },
    diff: { bg: ['#eef2f3', '#cdd5d8'], accent: '#8fb8bd', ink: '#16323a', gx: 0.2, gy: 0.12, glow: 0.24, dark: false },
    json: { bg: ['#221a0d', '#08090a'], accent: '#c2b28f', ink: '#eef4fa', gx: 0.26, gy: 0.12, glow: 0.24, dark: true },
    decode: { bg: ['#151a30', '#07080a'], accent: '#a8a8c9', ink: '#eef4fa', gx: 0.3, gy: 0.12, glow: 0.26, dark: true }
  };

  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rgba(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  function base(ctx, meta) {
    const g = ctx.createLinearGradient(0, 0, SPACE * 0.85, SPACE);
    g.addColorStop(0, meta.bg[0]);
    g.addColorStop(1, meta.bg[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SPACE, SPACE);

    const r = SPACE * 0.8;
    const glow = ctx.createRadialGradient(meta.gx * SPACE, meta.gy * SPACE, 0, meta.gx * SPACE, meta.gy * SPACE, r);
    glow.addColorStop(0, rgba(meta.accent, meta.glow));
    glow.addColorStop(1, rgba(meta.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SPACE, SPACE);
  }

  function finish(ctx, meta) {
    const vig = ctx.createRadialGradient(SPACE / 2, SPACE * 0.46, 0, SPACE / 2, SPACE * 0.46, SPACE * 0.76);
    vig.addColorStop(0.42, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,' + (meta.dark ? 0.6 : 0.22) + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, SPACE, SPACE);
  }

  let noisePattern = null;
  function grain(ctx, size) {
    if (!noisePattern) {
      const tile = document.createElement('canvas');
      tile.width = 140;
      tile.height = 140;
      const tctx = tile.getContext('2d');
      const img = tctx.createImageData(140, 140);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 110 + Math.random() * 90;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      tctx.putImageData(img, 0, 0);
      noisePattern = tile;
    }
    const pattern = ctx.createPattern(noisePattern, 'repeat');
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  }

  function softDot(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.55, rgba(color, alpha * 0.55));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function box(ctx, x, y, w, h, r, fill, alpha, stroke, strokeAlpha) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = rgba(fill, alpha);
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = rgba(stroke, strokeAlpha);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function line(ctx, x1, y1, x2, y2, color, alpha, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const COVERS = {
    lens(ctx, m) {
      const c = m.ink;
      softDot(ctx, 712, 658, 430, c, 0.1);
      for (let i = 0; i < 6; i++) {
        const r = 180 + i * 100.4;
        ctx.beginPath();
        ctx.arc(712, 658, r, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(c, 0.42 - i * 0.055);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const x = 110 + ((i * 431) % 1180);
        const y = 120 + ((i * 733) % 1160);
        const r = 26 + ((i * 97) % 92);
        softDot(ctx, x, y, r * 1.5, c, 0.12 + ((i * 43) % 22) / 100);
      }
      line(ctx, 712, 90, 712, 1230, c, 0.22, 1.4);
      line(ctx, 120, 658, 1300, 658, c, 0.22, 1.4);
    },

    sbb(ctx, m) {
      const c = m.ink;
      for (let i = 0; i < 9; i++) {
        line(ctx, 720, 1440, -160 + i * 220, 170, c, 0.16 + (i % 4) * 0.06, 2);
      }
      for (let i = 0; i < 12; i++) {
        line(ctx, 300 - i * 16, 400 + i * 78, 1440 - (300 - i * 16), 400 + i * 78, c, Math.max(0.04, 0.5 - i * 0.032), 2 + i * 0.9);
      }
      softDot(ctx, 1090, 330, 190, c, 0.16);
      ctx.beginPath();
      ctx.arc(1090, 330, 110, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(c, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      line(ctx, 1090, 330, 1090, 262, c, 0.5, 2.4);
      line(ctx, 1090, 330, 1148, 330, c, 0.5, 2.4);
      box(ctx, 120, 1210, 1200, 54, 8, c, 0.1);
    },

    voci(ctx, m) {
      const c = m.ink;
      const cards = [
        { x: 250, y: 500, r: -10, a: 0.08, s: 0.92 },
        { x: 360, y: 450, r: 4, a: 0.12, s: 1 },
        { x: 470, y: 410, r: 15, a: 0.07, s: 0.95 }
      ];
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.filter = 'blur(60px)';
      ctx.beginPath();
      ctx.ellipse(770, 1070, 420, 110, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      cards.forEach((k) => {
        const cw = 640 * k.s;
        const ch = 440 * k.s;
        ctx.save();
        ctx.translate(720, 720);
        ctx.rotate((k.r * Math.PI) / 180);
        ctx.translate(-720, -720);
        box(ctx, k.x, k.y, cw, ch, 30, c, k.a, c, 0.34);
        box(ctx, k.x + 56, k.y + 150, cw * 0.46, 18, 9, c, 0.5);
        box(ctx, k.x + 56, k.y + 200, cw * 0.33, 18, 9, c, 0.3);
        box(ctx, k.x + 56, k.y + 250, cw * 0.4, 18, 9, c, 0.18);
        ctx.restore();
      });
    },

    flow(ctx, m) {
      const c = m.ink;
      const cols = [270, 620, 970];
      const rows = [[500, 740, 980], [420, 690, 950], [580, 820, 1070]];
      for (let ci = 0; ci < 3; ci++) {
        for (let ri = 0; ri < 3; ri++) {
          const x = cols[ci];
          const y = rows[ci][ri];
          if (ci < 2) {
            const nx = cols[ci + 1];
            const ny = rows[ci + 1][ri];
            ctx.beginPath();
            ctx.moveTo(x + 270, y + 50);
            ctx.bezierCurveTo(x + 340, y + 50, nx - 70, ny + 50, nx, ny + 50);
            ctx.strokeStyle = rgba(c, 0.4);
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          box(ctx, x, y, 270, 100, 16, c, 0.06 + ri * 0.03, c, 0.4);
          box(ctx, x + 24, y + 32, 124, 11, 5.5, c, 0.42);
          box(ctx, x + 24, y + 58, 80, 11, 5.5, c, 0.22);
        }
      }
    },

    palette(ctx, m) {
      const tones = ['#c25a78', '#d98fa1', '#a8445f', '#e3b3c0', '#8f3450', '#cf7690', '#b4556e', '#eac6d1', '#d2647f', '#9b3b56', '#e0a2b2', '#b8627a', '#f0d3dc', '#c9798e', '#a04a62', '#dba0b1'];
      for (let i = 0; i < 16; i++) {
        const x = 178 + (i % 4) * 278;
        const y = 178 + Math.floor(i / 4) * 278;
        box(ctx, x, y, 238, 238, 8, tones[i], 0.42 + (i % 4) * 0.14);
      }
      ctx.beginPath();
      ctx.roundRect(178, 456, 238, 238, 8);
      ctx.strokeStyle = rgba(m.ink, 0.6);
      ctx.lineWidth = 3;
      ctx.stroke();
      softDot(ctx, 360, 240, 340, '#ffffff', 0.18);
    },

    regex(ctx, m) {
      const c = m.ink;
      const brackets = [[210, 250], [520, 370], [830, 290], [1090, 450]];
      brackets.forEach(([x, y], i) => {
        const h = 300 + (i % 2) * 90;
        ctx.beginPath();
        ctx.moveTo(x + 56, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x + 56, y + h);
        ctx.strokeStyle = rgba(c, 0.8);
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 210, y);
        ctx.lineTo(x + 266, y);
        ctx.lineTo(x + 266, y + h);
        ctx.lineTo(x + 210, y + h);
        ctx.strokeStyle = rgba(c, 0.4);
        ctx.stroke();
      });
      [[430, 790], [760, 910], [1090, 730]].forEach(([x, y]) => {
        const r = 62;
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI) / 3;
          line(ctx, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, c, 0.66, 5);
        }
      });
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.arc(170 + (i % 13) * 88, 1080 + Math.floor(i / 13) * 74, 9, 0, Math.PI * 2);
        ctx.fillStyle = rgba(c, 0.5);
        ctx.fill();
      }
      line(ctx, 980, 1070, 980, 1210, c, 0.6, 5);
    },

    diff(ctx, m) {
      const c = m.ink;
      for (let i = 0; i < 12; i++) {
        box(ctx, 190, 290 + i * 70, 300 + ((i * 137) % 250), 26, 6, c, 0.35 + (i % 4) * 0.14);
        box(ctx, 760 + (i % 2) * 26, 290 + i * 70 + (i % 3) * 6, 260 + ((i * 211) % 290), 26, 6, c, 0.26 + (i % 3) * 0.16);
      }
      for (let i = 0; i < 7; i++) {
        const y = 290 + i * 140;
        line(ctx, 148, y + 13, 182, y + 13, c, 0.55, 2.4);
        line(ctx, 165, y - 3, 165, y + 29, c, 0.55, 2.4);
      }
      line(ctx, 722, 240, 722, 1210, c, 0.3, 1.6);
    },

    json(ctx, m) {
      const c = m.ink;
      const tree = [
        { x: 280, y: 290, w: 320 },
        { x: 280, y: 470, w: 250 },
        { x: 280, y: 650, w: 300 },
        { x: 780, y: 380, w: 260 },
        { x: 780, y: 560, w: 320 }
      ];
      line(ctx, 312, 382, 312, 470, c, 0.4, 2);
      line(ctx, 312, 562, 312, 650, c, 0.4, 2);
      ctx.beginPath();
      ctx.moveTo(600, 516);
      ctx.lineTo(690, 516);
      ctx.lineTo(690, 426);
      ctx.lineTo(780, 426);
      ctx.strokeStyle = rgba(c, 0.4);
      ctx.lineWidth = 2;
      ctx.stroke();
      line(ctx, 812, 472, 812, 560, c, 0.4, 2);
      tree.forEach((n, i) => {
        box(ctx, n.x, n.y, n.w, 92, 12, c, 0.05 + (i % 3) * 0.03, c, 0.45);
        box(ctx, n.x + 24, n.y + 28, n.w * 0.36, 11, 5.5, c, 0.45);
        box(ctx, n.x + 24, n.y + 54, n.w * 0.22, 11, 5.5, c, 0.22);
      });
      ctx.beginPath();
      ctx.moveTo(1010, 520);
      ctx.quadraticCurveTo(1056, 520, 1056, 564);
      ctx.lineTo(1056, 638);
      ctx.quadraticCurveTo(1056, 682, 1100, 682);
      ctx.quadraticCurveTo(1056, 682, 1056, 726);
      ctx.lineTo(1056, 800);
      ctx.quadraticCurveTo(1056, 844, 1010, 844);
      ctx.strokeStyle = rgba(c, 0.35);
      ctx.lineWidth = 4;
      ctx.stroke();
    },

    decode(ctx, m) {
      const c = m.ink;
      for (let i = 0; i < 6; i++) {
        line(ctx, 120, 290 + i * 145, 1320, 290 + i * 145, c, 0.18, 1.2);
      }
      line(ctx, 120, 1016, 1320, 1016, c, 0.55, 4);
      softDot(ctx, 700, 985, 520, c, 0.12);
      const baseY = 1020;
      for (let i = 0; i < 38; i++) {
        const x = 126 + i * 31;
        const amp = Math.abs(Math.sin(i * 0.7) * 0.55 + Math.sin(i * 0.21 + 1.2) * 0.45);
        const h = 70 + amp * 430;
        box(ctx, x, baseY - h, 18, h, 9, c, 0.28 + (i % 5) * 0.09);
      }
    }
  };

  function paint(canvas) {
    const name = canvas.dataset.cover;
    const draw = COVERS[name];
    const meta = META[name];
    if (!draw || !meta) return;
    const size = canvas.width || 720;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const s = size / SPACE;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    base(ctx, meta);
    draw(ctx, meta);
    finish(ctx, meta);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    grain(ctx, size);
    canvas.dataset.painted = '';
  }

  const canvases = Array.from(document.querySelectorAll('canvas[data-cover]'));
  if (!canvases.length) return;

  const run = (canvas) => {
    if (canvas.dataset.painted !== undefined) return;
    paint(canvas);
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '400px 0px' }
    );
    canvases.forEach((canvas) => io.observe(canvas));
  } else {
    canvases.forEach(run);
  }
})();
