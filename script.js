// Altijd bovenaan beginnen, ook na verversen.
history.scrollRestoration = 'manual';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Voor/na-schuif: slepen met muis of vinger, pijltjestoetsen via de range-input.
document.querySelectorAll('.ba').forEach((ba) => {
  const range = ba.querySelector('input');
  const set = (v) => {
    const x = Math.max(0, Math.min(100, v));
    range.value = x;
    ba.style.setProperty('--x', x + '%');
  };
  const follow = (e) => {
    const r = ba.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  let dragging = false;
  let touched = false;
  ba.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = touched = true;
    ba.setPointerCapture(e.pointerId);
    // Bij aanraking pas bewegen als er gesleept wordt, zodat scrollen niets verschuift.
    if (e.pointerType === 'mouse') follow(e);
  });
  ba.addEventListener('pointermove', (e) => { if (dragging) follow(e); });
  ['pointerup', 'pointercancel'].forEach((t) => ba.addEventListener(t, () => { dragging = false; }));
  range.addEventListener('input', () => { touched = true; set(+range.value); });
  set(50);
  // Eén keer heen en weer, zodat duidelijk is dat je kunt slepen.
  if (calm) return;
  const seen = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    seen.disconnect();
    const t0 = performance.now() + 400;
    requestAnimationFrame(function tick(t) {
      const p = Math.max(0, (t - t0) / 2200);
      if (touched) return;
      set(p >= 1 ? 50 : 50 + Math.sin(p * Math.PI * 2) * 22 * (1 - p * 0.3));
      if (p < 1) requestAnimationFrame(tick);
    });
  }, { threshold: 0.4 });
  seen.observe(ba);
});

// Diensten: panelen openen bij aanwijzen, tikken of Tab.
const panels = [...document.querySelectorAll('.panel')];
panels.forEach((p) => {
  const btn = p.querySelector('button');
  const open = () => panels.forEach((q) => {
    q.classList.toggle('open', q === p);
    q.querySelector('button').setAttribute('aria-expanded', q === p);
  });
  btn.addEventListener('click', open);
  let wait;
  p.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && matchMedia('(min-width: 1001px)').matches) wait = setTimeout(open, 90);
  });
  p.addEventListener('pointerleave', () => clearTimeout(wait));
});


// Werkwijze: plantjes groeien als ze in beeld komen.
const grow = new IntersectionObserver((list) => list.forEach((e) => {
  if (!e.isIntersecting) return;
  grow.unobserve(e.target);
  const i = [...e.target.parentNode.children].indexOf(e.target);
  setTimeout(() => e.target.classList.add('in'), matchMedia('(min-width: 801px)').matches ? i * 550 : 0);
}), { threshold: 0.35 });
document.querySelectorAll('.how li').forEach((li) => grow.observe(li));

// Contact: bericht schrijft zichzelf en opent in WhatsApp.
const form = document.getElementById('form');
const preview = document.getElementById('preview');
function message() {
  const f = new FormData(form), t = form.dataset;
  const v = (k) => (f.get(k) || '').trim();
  const who = [v('naam') && `${t.name} ${v('naam')}`, v('plaats') && (v('naam') ? `${t.from} ${v('plaats')}` : '')].filter(Boolean).join(' ');
  const jobs = f.getAll('wat');
  return [
    t.hi + (who ? ` ${who}.` : ''),
    jobs.length ? `${t.help}\n${jobs.map((j) => '• ' + j).join('\n')}` : t.quote,
    [v('grootte') && `${t.size} ${v('grootte')}`, v('wanneer') && `${t.when} ${v('wanneer')}`].filter(Boolean).join('\n'),
    v('bericht'),
  ].filter(Boolean).join('\n\n');
}
function refresh() {
  const m = message();
  if (preview.textContent === m) return;
  preview.textContent = m;
  preview.classList.remove('pop');
  void preview.offsetWidth;
  preview.classList.add('pop');
}
form.addEventListener('input', refresh);
refresh();
document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', () => {
  a.dataset.pick.split(' ').forEach((id) => { form.querySelector(`[data-id="${id}"]`).checked = true; });
  refresh();
}));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  preview.textContent = form.dataset.sent;
});

// Hero: een tuin die uit de onderrand groeit, wiegt in de wind en opzij buigt voor de muis.
{
  const cv = document.querySelector('.garden'), hero = cv.parentNode, g = cv.getContext('2d');
  let W, H, plants = [], mx = -999, my = -999, on = false, t0 = null, seed;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + rnd() * (b - a);
  const clamp = (v) => Math.max(0, Math.min(1, v));

  function plant() {
    const b = hero.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = b.width; H = b.height;
    cv.width = W * dpr; cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Meet de tekst, zodat er nooit een plant voor of achter de woorden groeit.
    const range = document.createRange();
    let right = 0, bottom = 0;
    hero.querySelectorAll('h1, p, .btn').forEach((el) => {
      range.selectNodeContents(el);
      const r = el.matches('.btn') ? el.getBoundingClientRect() : range.getBoundingClientRect();
      right = Math.max(right, r.right - b.left); bottom = Math.max(bottom, r.bottom - b.top);
    });
    const low = Math.max(60, H - bottom - 36), tall = H * 0.86;
    const max = (x) => {
      if (W < 900) return low;
      const u = clamp((x - right - 70) / 230);
      return low + (Math.max(low, tall) - low) * u * u * (3 - 2 * u);
    };
    seed = 4211; plants = [];
    let z = 0;
    const layer = (gap, lo, hi, color, types) => {
      for (let x = between(0, gap); x < W; x += gap * between(0.6, 1.4)) {
        plants.push({ x, z, h: max(x) * between(lo, hi), color, type: types[(rnd() * types.length) | 0], lean: between(-0.12, 0.12), ph: between(0, 6), wait: between(0, 700) + (x / W) * 500, size: between(0.85, 1.2), b: 0, v: 0 });
      }
      z++;
    };
    layer(58, 0.62, 0.97, '#dfedc9', ['leafy', 'fern', 'leafy']);
    layer(50, 0.45, 0.85, '#b5d46f', ['leafy', 'bloom', 'fern']);
    layer(46, 0.32, 0.68, '#7dae35', ['leafy', 'fern', 'bloom', 'leafy']);
    layer(40, 0.2, 0.48, '#3d7a30', ['leafy', 'fern']);
    layer(38, 0.12, 0.32, '#245526', ['leafy', 'fern', 'grass']);
    layer(7, 0.06, 0.16, '#12331c', ['grass']);
  }

  function leaf(x, y, a, len, wide) {
    const c = Math.cos(a), s = Math.sin(a);
    const pt = (u, w) => [x + c * u - s * w, y + s * u + c * w];
    g.moveTo(x, y);
    g.quadraticCurveTo(...pt(len * 0.45, wide), ...pt(len, 0));
    g.quadraticCurveTo(...pt(len * 0.45, -wide), x, y);
  }

  function draw(p, t) {
    const k = clamp((t - p.wait) / 1900), grown = 1 - Math.pow(1 - k, 3);
    if (!grown) return;
    const h = p.h * grown;
    const d = p.x - mx;
    const goal = Math.abs(d) < 130 && my > H - h - 70 ? Math.sign(d || 1) * (1 - Math.abs(d) / 130) * h * 0.38 : 0;
    p.v = (p.v + (goal - p.b) * 0.03) * 0.9; p.b += p.v;
    const bend = p.lean * h + Math.sin(t / 1300 + p.ph + p.x / 260) * h * 0.035 + p.b;
    const x0 = p.x, y0 = H + 4, x1 = p.x, y1 = H - h * 0.5, x2 = p.x + bend, y2 = H - h;
    p.tx = x2; p.ty = y2;
    const at = (s) => { const r = 1 - s; return [r * r * x0 + 2 * r * s * x1 + s * s * x2, r * r * y0 + 2 * r * s * y1 + s * s * y2, Math.atan2(2 * r * (y1 - y0) + 2 * s * (y2 - y1), 2 * r * (x1 - x0) + 2 * s * (x2 - x1))]; };
    g.fillStyle = g.strokeStyle = p.color;
    g.beginPath();
    if (p.type === 'grass') {
      const w = 3.4 * p.size;
      g.moveTo(x0 - w, y0); g.quadraticCurveTo(x1 - w * 0.7, y1, x2, y2); g.quadraticCurveTo(x1 + w * 0.7, y1, x0 + w, y0);
      g.fill(); return;
    }
    g.lineWidth = 2.4 * p.size;
    g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
    g.beginPath();
    const base = Math.min(46, 16 + p.h * 0.11) * p.size;
    const n = p.type === 'fern' ? Math.max(7, Math.round(p.h / 13)) : Math.max(3, Math.round(p.h / 36));
    for (let i = 0; i < n; i++) {
      const s = 0.12 + (i / n) * 0.86;
      const open = clamp((grown - s * 0.75) * 4);
      if (!open) continue;
      const [x, y, a] = at(s);
      if (p.type === 'fern') {
        const len = base * 0.95 * Math.sin(Math.PI * (0.12 + s * 0.8)) * open;
        leaf(x, y, a + 1.0, len, len * 0.13); leaf(x, y, a - 1.0, len, len * 0.13);
      } else {
        if (p.type === 'bloom' && s > 0.6) continue;
        const len = base * (1.15 - s * 0.45) * open, side = i % 2 ? 1 : -1;
        leaf(x, y, a + side * 0.82, len, len * 0.36);
      }
    }
    if (p.type === 'leafy') { const [x, y, a] = at(1); leaf(x, y, a, base * 0.6 * grown, base * 0.2 * grown); }
    g.fill();
    if (p.type === 'bloom') {
      const r = Math.min(24, 9 + p.h * 0.045) * p.size * clamp((grown - 0.7) * 3.4);
      g.lineWidth = 1.3;
      for (let i = 0; i < 18; i++) {
        const a = i * 0.349 + p.ph, q = r * (i % 2 ? 1 : 0.68), x = x2 + Math.cos(a) * q, y = y2 + Math.sin(a) * q;
        g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke();
        g.beginPath(); g.arc(x, y, Math.max(0.1, r * 0.13), 0, 7); g.fill();
      }
    }
  }

  // Af en toe een bezoeker: een bij die op een bloem landt, een konijn dat achter het gras langs huppelt.
  let clock = 0, last = null, bee = null, rabbit = null, nextBee = 6, nextRabbit = 14;
  const rand = (a, b) => a + Math.random() * (b - a);
  const oval = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };

  function visitBee(dt) {
    if (!bee) {
      if (clock < nextBee) return;
      const spots = plants.filter((p) => p.type === 'bloom' && p.ty && p.x > 40 && p.x < W - 40);
      if (!spots.length) { nextBee = clock + 10; return; }
      const p = spots[(Math.random() * spots.length) | 0];
      bee = { p, t: 0, side: p.x > W / 2 ? W + 30 : -30, fly: 2.2 + Math.abs((p.x > W / 2 ? W : 0) - p.x) / 110, px: 0 };
    }
    bee.t += dt;
    const { p, t, side, fly } = bee, sit = 3;
    if (t > fly * 2 + sit) { bee = null; nextBee = clock + rand(25, 40); return; }
    const raw = t < fly ? t / fly : t < fly + sit ? 1 : 1 - (t - fly - sit) / fly;
    const u = raw * raw * (3 - 2 * raw), loose = Math.sin(Math.PI * Math.min(1, u * 1.02));
    const ty = p.ty - 12;
    const x = side + (p.tx - side) * u + Math.sin(t * 2.1) * 16 * loose;
    const y = ty + (1 - u) * 24 + Math.sin(t * 3.4) * 11 * loose + Math.sin(t * 9) * 1.5;
    const dir = raw === 1 ? (side > 0 ? -1 : 1) : x >= bee.px ? 1 : -1;
    bee.px = x;
    g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(0.12);
    const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 34));
    g.fillStyle = 'rgba(190,212,205,.75)';
    oval(-2, -6, 2.8, 5.5 * flap, -0.5); oval(2, -6, 2.6, 5 * flap, 0.35);
    g.fillStyle = '#e3b23c'; oval(0, 0, 7, 4.6);
    g.fillStyle = '#3a3220'; oval(6, -0.6, 2.8, 2.9); g.fillRect(-0.8, -4.4, 2, 8.8); g.fillRect(-4.2, -3.5, 1.9, 7);
    g.restore();
  }

  function visitRabbit(dt) {
    if (!rabbit) {
      if (clock < nextRabbit) return;
      const dir = Math.random() < 0.5 ? 1 : -1;
      rabbit = { dir, x: dir > 0 ? -60 : W + 60, hop: 0, rest: 0, look: W * rand(0.35, 0.7), looked: false };
    }
    const b = rabbit, k = W < 800 ? 0.95 : 1.25;
    if (b.rest > 0) b.rest -= dt;
    else {
      const step = Math.min(dt / 0.46, 1 - b.hop);
      b.hop += step; b.x += b.dir * step * 58 * k;
      if (b.hop >= 1) {
        b.hop = 0; b.rest = 0.14;
        if (!b.looked && (b.x - b.look) * b.dir > 0) { b.looked = true; b.rest = 1.8; }
      }
    }
    if (b.x < -80 || b.x > W + 80) { rabbit = null; nextRabbit = clock + rand(45, 70); return; }
    const q = b.hop, air = Math.sin(Math.PI * q), tilt = q ? -Math.cos(Math.PI * q) * 0.24 : 0;
    const ear = b.rest > 0.3 ? Math.sin(clock * 9) * 0.07 : -air * 0.45;
    g.save(); g.translate(b.x, H - 14 - air * 20 * k); g.scale(b.dir * k, k); g.rotate(tilt);
    g.fillStyle = '#8f7a61';
    oval(-13 - air * 7, -3, 9, 3.2, air * 0.7); oval(13 + air * 6, -5, 3, 6.5, -air * 0.8);
    oval(13, -39, 3, 11, -0.3 + ear);
    g.fillStyle = '#a58e72';
    oval(0, -16, 19, 11.5, -0.16); oval(-9, -13, 12, 11); oval(18, -26, 9.5, 8, 0.15); oval(18, -40, 3.1, 11, -0.08 + ear);
    g.fillStyle = '#f1e9dd'; oval(-20, -17, 5, 4.6);
    g.fillStyle = '#2e261c'; oval(21, -28, 1.4, 1.4);
    g.restore();
  }

  function frame(now) {
    if (t0 === null) t0 = now;
    const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now; clock += dt;
    g.clearRect(0, 0, W, H);
    const t = calm ? 9999 : now - t0;
    for (const p of plants) if (p.z < 4) draw(p, t);
    if (!calm) visitRabbit(dt);
    for (const p of plants) if (p.z >= 4) draw(p, t);
    g.fillStyle = '#12331c'; g.fillRect(0, H - 7, W, 7);
    if (!calm) visitBee(dt);
    if (on && !calm) requestAnimationFrame(frame);
  }
  plant();
  if (calm) frame(0);
  hero.addEventListener('pointermove', (e) => { const b = hero.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; });
  hero.addEventListener('pointerleave', () => { mx = my = -999; });
  new ResizeObserver(() => {
    const b = hero.getBoundingClientRect();
    if (Math.abs(b.width - W) < 2 && Math.abs(b.height - H) < 2) return;
    plant();
    if (calm) frame(0);
  }).observe(hero);
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was && !calm) requestAnimationFrame(frame); }).observe(hero);
}

// Blaadjes in de hero: ze dwarrelen neer en waaien weg voor de muis, als een bladblazer.
if (!calm) {
  const box = document.querySelector('.leaves'), hero = box.parentNode;
  const tint = ['#8ab833', '#a9cb5b', '#5f9138'];
  const leaves = Array.from({ length: innerWidth > 800 ? 16 : 8 }, (_, i) => {
    box.insertAdjacentHTML('beforeend', `<svg><use href="#leaf" transform="translate(2 18) scale(.55)" fill="${tint[i % 3]}"/></svg>`);
    return { el: box.lastChild, x: Math.random() * box.clientWidth, y: -30 - Math.random() * 500, vx: 0, vy: 0, r: Math.random() * 360, vr: 1, n: Math.random() * 9 };
  });
  let mx = -999, my = -999, px = 0, power = 0, on = false;
  hero.addEventListener('pointermove', (e) => {
    const b = box.getBoundingClientRect();
    mx = e.clientX - b.left; my = e.clientY - b.top;
    power = Math.min(1, Math.abs(mx - px) / 12 + 0.25); px = mx;
  });
  hero.addEventListener('pointerleave', () => { mx = -999; });
  let sy = scrollY;
  addEventListener('scroll', () => {
    const d = Math.min(30, Math.abs(scrollY - sy)); sy = scrollY;
    leaves.forEach((l) => { l.vx += d * 0.012 * (0.5 + Math.random()); l.vy -= d * 0.012; });
  }, { passive: true });
  function tick() {
    if (!on) return;
    const W = box.clientWidth, floor = box.clientHeight - 20;
    power *= 0.94;
    for (const l of leaves) {
      l.n += 0.03;
      const dx = l.x - mx, dy = l.y - my, d = Math.hypot(dx, dy) || 1;
      if (d < 170) { const k = (1 - d / 170) * power * 1.6; l.vx += dx / d * k; l.vy += (dy / d) * k - k * 0.5; l.vr += k * 4; }
      const down = l.y >= floor;
      if (down && l.vy >= 0) { l.y = floor; l.vy = 0; l.vx *= 0.88; l.vr *= 0.85; }
      else { l.vy = Math.min(l.vy + 0.03, 1.1); l.vx = l.vx * 0.98 + Math.sin(l.n) * 0.035; l.vr = l.vr * 0.98 + Math.sin(l.n) * 0.05; }
      l.x += l.vx; l.y += l.vy; l.r += l.vr;
      if (l.x < -40 || l.x > W + 40) Object.assign(l, { x: Math.random() * W, y: -40 - Math.random() * 300, vx: 0, vy: 0, vr: 1 });
      l.el.style.transform = `translate(${l.x}px,${l.y}px) rotate(${l.r}deg)`;
    }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(tick); }).observe(hero);
}

// Taalwissel: blijf op dezelfde plek op de pagina.
try {
  const y = sessionStorage.getItem('lang-y');
  sessionStorage.removeItem('lang-y');
  if (y !== null) scrollTo({ top: +y * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' });
  document.querySelectorAll('.lang a').forEach((a) => a.addEventListener('click', () => {
    sessionStorage.setItem('lang-y', scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  }));
} catch {}
