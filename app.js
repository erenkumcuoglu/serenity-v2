/* ════════════════════════════════════════════
   SERENITY v2 — interactions + parallax engine
   ════════════════════════════════════════════ */

(() => {
const root = document.documentElement;
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ─── NAV ─── */
const nav = $('#nav');
const onScrollNav = () => nav.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

const mobNav = $('#mobNav');
$('#navBurger')?.addEventListener('click', () => mobNav.classList.add('open'));
$('#mobClose')?.addEventListener('click', () => mobNav.classList.remove('open'));
$$('#mobNav a').forEach(a => a.addEventListener('click', () => mobNav.classList.remove('open')));

/* ─── REVEAL ─── */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
}, { threshold: .14, rootMargin: '0px 0px -60px 0px' });
$$('.rv').forEach(el => ro.observe(el));

/* ─── COUNTERS ─── */
function countTo(id, target, suffix = '', delay = 0) {
  const el = document.getElementById(id);
  if (!el) return;
  setTimeout(() => {
    let v = 0;
    const step = target / 50;
    const t = setInterval(() => {
      v = Math.min(v + step, target);
      el.textContent = Math.floor(v) + suffix;
      if (v >= target) clearInterval(t);
    }, 28);
  }, delay);
}
const heroObs = new IntersectionObserver(e => {
  if (e[0].isIntersecting) {
    countTo('c1', 200, '+', 150);
    countTo('c2', 10, '', 300);
    countTo('c3', 100, '', 450);
    heroObs.disconnect();
  }
}, { threshold: .3 });
heroObs.observe($('#hero'));

/* ─── PARALLAX ENGINE ─── */
/* For each .k-scene and .m-scene we drive layered transforms based on
   the section's scroll-progress (0 → 1 across its tall outer container). */

const intensity = () => parseFloat(getComputedStyle(root).getPropertyValue('--plx')) || 1;

const parallaxTargets = [];

function registerScene(scene) {
  const layers = [
    { el: scene.querySelector('.k-bg, .m-bg'),       fromY: -120, toY: 120, blurOut: true },
    { el: scene.querySelector('.k-eyebrow'),         fromY:   60, toY:  -60 },
    { el: scene.querySelector('.k-headline'),        fromY:  100, toY: -100, opacityCurve: true },
    { el: scene.querySelector('.k-caption'),         fromY:  140, toY:  -40 },
    { el: scene.querySelector('.m-left'),            fromY:  120, toY: -120, opacityCurve: true },
    { el: scene.querySelector('.m-right'),           fromY:   80, toY:  -80, opacityCurve: true, delay: .08 },
  ].filter(l => l.el);
  parallaxTargets.push({ scene, layers });
}

$$('.k-scene, .m-scene').forEach(registerScene);

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function tick() {
  const vh = innerHeight;
  const intensityVal = intensity();
  for (const { scene, layers } of parallaxTargets) {
    const r = scene.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) continue;
    // progress: 0 when scene's top hits viewport top, 1 when bottom hits viewport top.
    const total = r.height - vh;
    const scrolled = -r.top;
    const p = clamp01(scrolled / total);
    for (const L of layers) {
      const d = L.delay || 0;
      const lp = clamp01((p - d) / (1 - d));
      const y = lerp(L.fromY, L.toY, lp) * intensityVal;
      let scale = 1;
      if (L.scaleFrom !== undefined) scale = lerp(L.scaleFrom, L.scaleTo, lp);
      let opacity = 1;
      if (L.opacityCurve) {
        // bell curve: low at edges, full in mid
        const dist = Math.abs(lp - .5) * 2;
        opacity = clamp01(1 - Math.pow(dist, 2.4) * .85);
      }
      let blur = 0;
      if (L.blurOut) {
        blur = Math.pow(lp, 1.8) * 30;
      }
      L.el.style.transform = `translate3d(0, ${y}px, 0)${scale !== 1 ? ` scale(${scale.toFixed(3)})` : ''}`;
      if (L.opacityCurve) L.el.style.opacity = opacity.toFixed(3);
      if (L.blurOut) L.el.style.filter = `blur(${blur.toFixed(1)}px)`;
    }
  }
  // pull-quote band parallax
  pqTick();
  requestAnimationFrame(tick);
}

const pqBands = $$('.pq');
function pqTick() {
  const vh = innerHeight;
  for (const band of pqBands) {
    const r = band.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) continue;
    const p = (vh - r.top) / (vh + r.height);
    const bg = band.querySelector('.pq-bg');
    if (bg) bg.style.transform = `translate3d(0, ${(p - .5) * 24 * intensity()}%, 0)`;
  }
}

requestAnimationFrame(tick);

/* ─── SCENE PROGRESS DOTS ─── */
const sceneDots = $('#sceneDots');
const sceneDotEls = $$('.scene-dot', sceneDots);
const allScenes = [...$$('.k-scene'), ...$$('.m-scene')];
function updateDots() {
  // show only while inside kalite or modeller
  const kalite = $('#kalite');
  const modeller = $('#modeller');
  const inK = scrollY + innerHeight * .4 > kalite.offsetTop &&
              scrollY < kalite.offsetTop + kalite.offsetHeight;
  const inM = scrollY + innerHeight * .4 > modeller.offsetTop &&
              scrollY < modeller.offsetTop + modeller.offsetHeight;
  sceneDots.classList.toggle('visible', inK || inM);
  // determine current scene by closest center to viewport center
  let active = -1, minDist = Infinity;
  allScenes.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    const mid = r.top + r.height / 2;
    const d = Math.abs(mid - innerHeight / 2);
    if (d < minDist) { minDist = d; active = i; }
  });
  sceneDotEls.forEach((d, i) => d.classList.toggle('active', i === active));
}
addEventListener('scroll', updateDots, { passive: true });
updateDots();
sceneDotEls.forEach((dot, i) => {
  dot.addEventListener('click', () => {
    const target = allScenes[i];
    if (!target) return;
    scrollTo({ top: target.offsetTop + 20, behavior: 'smooth' });
  });
});

/* ─── ACCORDION ─── */
$$('.acc-q').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.acc-item');
    const open = item.classList.contains('open');
    $$('.acc-item.open').forEach(i => i.classList.remove('open'));
    if (!open) item.classList.add('open');
    // animate height
    const inner = item.querySelector('.acc-a');
    inner.style.maxHeight = item.classList.contains('open') ? inner.scrollHeight + 'px' : '0';
  });
});

/* ─── FORM ─── */
$('#teklifForm')?.addEventListener('submit', e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  const msg = encodeURIComponent(
    `Merhaba, Serenity Karavan teklif talebim:\n\n`
    + `Ad: ${data.ad}\nTel: ${data.tel}\n`
    + (data.email ? `Email: ${data.email}\n` : '')
    + `Model: ${data.model}\nTeslim: ${data.tarih}\n`
    + (data.mesaj ? `Not: ${data.mesaj}` : '')
  );
  window.open(`https://wa.me/905322129316?text=${msg}`, '_blank');
});

})();
