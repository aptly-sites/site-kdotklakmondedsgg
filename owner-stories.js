// Each character sits on its own drum. Changing guarantee spins every drum to its new character,
// left to right, with motion blur that clears as the drum slows.
// Icons: Phosphor Icons, duotone (MIT).
(() => {
  const section = document.getElementById('owner-guarantees');
  if (!section) return;
  const plate = section.querySelector('.figure-panel'), cv = plate.querySelector('canvas'), c = cv.getContext('2d');
  const cap = plate.querySelector('.caption'), rows = [...section.querySelectorAll('li')];
  const reduced = (window.copperVineMotion || matchMedia('(prefers-reduced-motion: reduce)')), phone = matchMedia('(max-width: 860px)');
  const SPIN = 1500, STAGGER = 110, MOVE = 900, ARC = .82;   // ms, ms, ms, radians between characters
  const DIGITS = '0123456789', LETTERS = 'aenortdy';
  let active = -1, raf = 0, start = 0, W = 0, H = 0, D = 1, size = 0, size0 = 0, size1 = 0, cols = [];

  const font = px => { c.font = `400 ${px}px "Bree Serif", Georgia, serif`; };
  const spinEase = t => 1 - Math.pow(1 - Math.pow(t, 1.5), 4);
  const moveEase = t => 1 - Math.pow(1 - t, 4);
  const clamp = t => Math.max(0, Math.min(1, t));

  function fit() {
    W = plate.clientWidth; H = plate.clientHeight; D = Math.min(2, devicePixelRatio || 1);
    cv.width = W * D; cv.height = H * D;
    return W > 0;
  }
  // Centre of every character, in ems, so size and position can glide between figures.
  function measure(text) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.letterSpacing = '0px'; font(100);
    const w = s => c.measureText(s).width / 100, TIGHT = .045;
    const at = [...text].map((ch, i) => w(text.slice(0, i + 1)) - w(ch) / 2 - i * TIGHT);
    return { at, size: Math.min(230, (W - 88) / (w(text) - (text.length - 1) * TIGHT)) };
  }
  function aim(text, spin) {
    const m = measure(text), n = Math.max(cols.length, text.length);
    size0 = size || m.size; size1 = m.size;
    for (let i = 0; i < n; i++) {
      const last = m.at[m.at.length - 1];
      const k = cols[i] ||= { strip: [' '], p: 0, x: m.at[i] };
      const from = Math.floor(k.p), ch = text[i] || ' ';
      const pool = /[a-z]/i.test(ch) ? LETTERS : DIGITS;
      k.strip = k.strip.slice(from, from + 2); k.p -= from;
      // Blank ends and punctuation turn less, so the figure never reads as noise.
      const turns = !spin ? 0 : ch === ' ' ? 2 : 11 + i * 2, seed = Math.random() * 10 | 0;
      for (let j = 0; j < turns; j++) k.strip.push(ch === ' ' ? ' ' : pool[(seed + j) % pool.length]);
      k.strip.push(ch);
      k.p0 = k.p; k.p1 = k.strip.length - 1; k.x0 = k.x; k.x1 = m.at[i] ?? last;
    }
  }
  function draw(ms) {
    size = size0 + (size1 - size0) * moveEase(clamp(ms / MOVE));
    c.setTransform(D, 0, 0, D, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    font(size);
    const mid = H * .43, R = size * 1.02;
    cols.forEach((k, i) => {
      const pos = t => k.p0 + (k.p1 - k.p0) * spinEase(clamp((t - i * STAGGER) / SPIN));
      k.p = pos(ms); k.x = k.x0 + (k.x1 - k.x0) * moveEase(clamp(ms / MOVE));
      const back = pos(ms - 14), travel = k.p - back, n = Math.max(1, Math.min(18, Math.ceil(travel * size / 4)));
      const rest = clamp(travel * 14);            // 0 when still: the neighbours fade out as the drum stops
      for (let q = 0; q < n; q++) {
        const p = n === 1 ? k.p : back + travel * (q + .5) / n;
        for (let j = Math.max(0, Math.floor(p) - 1); j <= Math.min(k.strip.length - 1, Math.floor(p) + 2); j++) {
          const a = (p - j) * ARC, cos = Math.cos(a);
          if (cos <= .05 || k.strip[j] === ' ') continue;
          const near = clamp(1 - Math.abs(p - j)), alpha = cos * cos * (near + (1 - near) * rest) / n;
          c.globalAlpha = alpha;
          c.setTransform(D, 0, 0, D * cos, (44 + k.x * size) * D, (mid + R * Math.sin(a)) * D);
          c.fillText(k.strip[j], 0, size * .36);
        }
      }
    });
    // Tint everything drawn so far with one copper sheen across the figure.
    c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(44, mid - size * .5, W - 44, mid + size * .5);
    g.addColorStop(0, '#f3c5ad'); g.addColorStop(.5, '#d9977a'); g.addColorStop(1, '#bd7455');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  const length = () => SPIN + STAGGER * (cols.length - 1);
  function settle() { cols = cols.filter((k, i) => i < rows[active].dataset.fig.length); }
  function tick(now) {
    const ms = Math.max(0, now - start), end = length(); draw(Math.min(ms, end));
    if (ms < end) raf = requestAnimationFrame(tick); else { raf = 0; settle(); }
  }
  function show(i) {
    if (i === active) return;
    active = i;
    rows.forEach((r, k) => {
      r.classList.toggle('on', k === i);
      r.querySelector('button').setAttribute('aria-pressed', String(k === i));
    });
    cap.textContent = rows[i].dataset.cap;
    if (!reduced.matches) cap.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
    cancelAnimationFrame(raf); raf = 0;
    if (phone.matches || (!W && !fit())) return;
    aim(rows[i].dataset.fig, !reduced.matches);
    if (reduced.matches) { draw(1e6); return settle(); }
    start = performance.now(); raf = requestAnimationFrame(tick);
  }
  rows.forEach((r, i) => {
    let wait;
    // A short pause stops the drums re-spinning while the cursor just passes through.
    r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) wait = setTimeout(show, 90, i); });
    r.addEventListener('pointerleave', () => clearTimeout(wait));
    r.addEventListener('click', () => show(i));
  });
  new ResizeObserver(() => {
    if (!fit() || active < 0) return;
    cancelAnimationFrame(raf); raf = 0; cols = []; size = 0;
    aim(rows[active].dataset.fig, false); draw(1e6);
  }).observe(plate);
  // On phones the card crossing the middle of the screen is the active one.
  const middle = new IntersectionObserver(es => {
    if (phone.matches) for (const e of es) if (e.isIntersecting) show(rows.indexOf(e.target));
  }, { rootMargin: '-45% 0px -45% 0px' });
  rows.forEach(r => middle.observe(r));
  Promise.race([document.fonts.load('400 100px "Bree Serif"', '$0123'), new Promise(r => setTimeout(r, 2000))]).catch(() => {}).then(() => {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (active < 0) show(0); } }, { threshold: .2 });
    io.observe(section.querySelector('.layout'));
  });
})();

const reviewSection = document.querySelector('.client-reviews');
if (reviewSection) {
  const reviewWall = reviewSection.querySelector('.review-wall');
  const reviewCards = [...reviewWall.children];
  const readReviews = reviewSection.querySelector('[data-read]');
  const pauseReviews = reviewSection.querySelector('[data-pause]');
  const smallReviews = matchMedia('(max-width:700px)');
  const staticReviews = (window.copperVineMotion || matchMedia('(prefers-reduced-motion:reduce)'));
  function layoutReviews() {
    const moving = !staticReviews.matches && readReviews.getAttribute('aria-expanded') === 'false';
    const count = smallReviews.matches ? 1 : 2;
    reviewSection.classList.toggle('moving', moving);
    pauseReviews.hidden = !moving;
    readReviews.hidden = staticReviews.matches;
    reviewWall.replaceChildren();
    for (let col = 0; col < count; col++) {
      const track = document.createElement('div');
      track.className = 'review-track';
      const group = document.createElement('div');
      group.className = 'review-group';
      group.append(...reviewCards.filter((_, index) => index % count === col));
      track.append(group);
      if (moving) {
        const duplicate = group.cloneNode(true);
        duplicate.setAttribute('aria-hidden','true');
        duplicate.querySelectorAll('a').forEach(link => {link.tabIndex = -1;});
        track.append(duplicate);
      }
      reviewWall.append(track);
    }
  }
  readReviews.addEventListener('click', () => {
    const expand = readReviews.getAttribute('aria-expanded') === 'false';
    readReviews.setAttribute('aria-expanded', String(expand));
    readReviews.textContent = expand ? 'Show scrolling wall' : 'Read all reviews';
    layoutReviews();
  });
  pauseReviews.addEventListener('click', () => {
    const paused = reviewSection.classList.toggle('paused');
    pauseReviews.textContent = paused ? 'Resume motion' : 'Pause motion';
  });
  smallReviews.addEventListener('change',layoutReviews);
  staticReviews.addEventListener('change',layoutReviews);
  layoutReviews();
}
