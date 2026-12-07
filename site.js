(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const screen = document.querySelector('.screen');
  const canvas = document.querySelector('.field');
  const motionBtn = document.querySelector('.motion');
  const motionIcon = motionBtn ? motionBtn.querySelector('use') : null;
  const posts = document.getElementById('posts');
  const profile = document.getElementById('profile');
  const sectionLinks = Array.from(document.querySelectorAll('.section-link'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (v) => {
    const n = clamp(v);
    return n * n * (3 - 2 * n);
  };

  let scene = null;
  let w = 0;
  let h = 0;
  let dpr = 0;
  let frame = 0;
  let progress = 0;
  let target = 0;
  let px = 0;
  let py = 0;
  let aimX = 0;
  let aimY = 0;
  let elapsed = 0;
  let previous = 0;
  let lastDraw = 0;
  let paused = false;
  let animated = false;
  let inView = true;

  function header() {
    body.classList.toggle('scrolled', window.scrollY > 28);
    if (!posts || !profile) return;
    const threshold = window.innerHeight * 0.4;
    const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const postsTop = posts.getBoundingClientRect().top;
    const isProfile = atEnd || profile.getBoundingClientRect().top <= threshold;
    const isPosts = !isProfile && postsTop <= threshold;
    sectionLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      const current = (isPosts && href.indexOf('#posts') > -1) || (isProfile && href.indexOf('#profile') > -1);
      if (current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function makeLayer(layerW, layerH) {
    const layer = document.createElement('canvas');
    layer.width = layerW;
    layer.height = layerH;
    return layer;
  }

  function schedule() {
    if (!animated || frame || document.hidden || !inView) return;
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (!animated || document.hidden || !inView) return;
    const dt = previous ? Math.min((now - previous) / 1000, 0.08) : 1 / 60;
    previous = now;
    const ease = 1 - Math.exp(-dt * 15);
    progress += (target - progress) * ease;
    px += (aimX - px) * ease;
    py += (aimY - py) * ease;
    const settling =
      Math.abs(target - progress) > 0.0002 ||
      Math.abs(aimX - px) > 0.002 ||
      Math.abs(aimY - py) > 0.002;
    if (!paused) elapsed += dt;
    // Full frame rate while the scene moves; a calm 30 fps while it breathes.
    if (settling || (!paused && now - lastDraw >= 32)) {
      scene.draw(progress, elapsed, px, py);
      lastDraw = now;
    }
    if (!paused || settling) schedule();
    else previous = 0;
  }

  function updateScroll() {
    header();
    if (!animated || !w || !h) return;
    target = clamp(window.scrollY / Math.max(1, h * 1.05));
    screen.style.setProperty('--title-shift', Math.round(smooth(target / 0.58) * w * 0.5) + 'px');
    screen.style.setProperty('--control-shift', Math.round(smooth(target / 0.18) * 84) + 'px');
    if (posts) posts.style.setProperty('--entry-lift', Math.round((1 - smooth((target - 0.3) / 0.67)) * 28) + 'px');
    schedule();
  }

  function resize() {
    if (!screen || !canvas) {
      header();
      return;
    }
    const nextW = screen.clientWidth;
    const nextH = screen.clientHeight;
    if (!nextW || !nextH) {
      header();
      return;
    }
    const nextDpr = Math.min(window.devicePixelRatio || 1, 1.6);
    if (nextW !== w || nextH !== h || nextDpr !== dpr) {
      w = nextW;
      h = nextH;
      dpr = nextDpr;
      scene.resize(w, h, dpr);
      scene.draw(progress, elapsed, px, py);
    }
    updateScroll();
  }

  function setMotion() {
    if (!screen || !canvas) return;
    animated = !reduced.matches;
    root.classList.toggle('js-motion', animated);
    paused = false;
    if (motionBtn) {
      motionBtn.hidden = !animated;
      motionBtn.setAttribute('aria-label', 'Pause animation');
      motionBtn.setAttribute('aria-pressed', 'false');
      motionBtn.title = 'Pause animation';
      if (motionIcon) motionIcon.setAttribute('href', '#pause');
    }
    if (!scene) scene = createMonogram(canvas, makeLayer);
    canvas.hidden = false;
    if (!animated) {
      progress = target = 0;
      px = aimX = 0;
      py = aimY = 0;
      elapsed = 0;
      previous = 0;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      screen.style.removeProperty('--title-shift');
      screen.style.removeProperty('--control-shift');
      if (posts) posts.style.removeProperty('--entry-lift');
    }
    w = 0;
    h = 0;
    dpr = 0;
    resize();
    schedule();
  }

  if (motionBtn) {
    motionBtn.addEventListener('click', () => {
      paused = !paused;
      const label = paused ? 'Resume animation' : 'Pause animation';
      motionBtn.setAttribute('aria-label', label);
      motionBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      motionBtn.title = label;
      if (motionIcon) motionIcon.setAttribute('href', paused ? '#play' : '#pause');
      schedule();
    });
  }

  if (screen) {
    screen.addEventListener('pointermove', (event) => {
      if (!animated || paused || !finePointer.matches || event.pointerType === 'touch') return;
      aimX = (event.clientX / w) * 2 - 1;
      aimY = (event.clientY / h) * 2 - 1;
      schedule();
    });
    screen.addEventListener('pointerleave', () => {
      if (!animated || paused) return;
      aimX = 0;
      aimY = 0;
      schedule();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      previous = 0;
    } else {
      if (scene) scene.draw(progress, elapsed, px, py);
      schedule();
    }
  });

  if (screen && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) {
        if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        previous = 0;
      } else {
        schedule();
      }
    }).observe(screen);
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('hashchange', header);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pageshow', () => {
    resize();
    schedule();
  });
  reduced.addEventListener('change', setMotion);

  header();
  setMotion();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!scene) return;
      scene.rebuild();
      resize();
      scene.draw(progress, elapsed, px, py);
    });
  }
})();
