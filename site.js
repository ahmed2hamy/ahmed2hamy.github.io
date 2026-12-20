/* Portfolio v2 — progressive enhancement only. Every page reads fine without this file. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) document.documentElement.classList.add('js');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- 1. count-up numbers ---------- */
  /* years since a start date (YYYY-MM), so the number stays correct without edits */
  document.querySelectorAll('[data-since]').forEach((el) => {
    const [y, m] = el.dataset.since.split('-').map(Number), now = new Date();
    let n = now.getFullYear() - y - (now.getMonth() + 1 < m ? 1 : 0);
    if (n < 1) n = 1;
    el.dataset.count = n; el.textContent = n + (el.dataset.suffix || '');
  });
  const counters = [...document.querySelectorAll('[data-count]')];
  const fmt = (el, v) => (el.textContent = (el.dataset.dec ? v.toFixed(+el.dataset.dec) : Math.round(v)) + (el.dataset.suffix || ''));
  const runCount = (el) => {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1700;
    const tick = (t) => {
      const k = clamp((t - t0) / dur), e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
      fmt(el, to * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (reduce || !('IntersectionObserver' in window)) { /* keep the written value */ }
  else {
    counters.forEach((el) => fmt(el, 0));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { io.unobserve(e.target); runCount(e.target); }
    }), { threshold: 0.6 });
    counters.forEach((el) => io.observe(el));
  }

  /* ---------- 2. pixelated image reveal ---------- */
  const STEPS = [5, 9, 16, 28, 48, 84];
  const place = (img) => {
    const cs = getComputedStyle(img), W = img.clientWidth, H = img.clientHeight;
    if (!W || !H || !img.naturalWidth) return null;
    const fit = cs.objectFit, [px, py] = cs.objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    let s = fit === 'contain' ? Math.min(W / iw, H / ih) : fit === 'cover' ? Math.max(W / iw, H / ih) : W / iw;
    const dw = iw * s, dh = ih * s;
    return { W, H, dx: (W - dw) * (isNaN(px) ? .5 : px), dy: (H - dh) * (isNaN(py) ? .5 : py), dw, dh };
  };
  const pixelate = (img) => {
    const g = place(img);
    if (!g) { img.classList.add('px-done'); return; }
    const c = document.createElement('canvas');
    c.className = 'px'; c.width = g.W; c.height = g.H; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${g.W}px;height:${g.H}px;border-radius:${getComputedStyle(img).borderRadius}`;
    img.after(c);
    const ctx = c.getContext('2d'), tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
    img.classList.add('px-done'); /* real image sits under the canvas, hidden until the end */
    let i = 0;
    const frame = () => {
      if (i >= STEPS.length) { c.classList.add('out'); setTimeout(() => c.remove(), 260); return; }
      const cols = STEPS[i++], scale = cols / g.dw;
      tmp.width = Math.max(1, Math.round(g.dw * scale)); tmp.height = Math.max(1, Math.round(g.dh * scale));
      tctx.imageSmoothingEnabled = true; tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
      ctx.clearRect(0, 0, g.W, g.H); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, g.dx, g.dy, g.dw, g.dh);
      setTimeout(frame, 95);
    };
    frame();
  };
  const imgs = [...document.querySelectorAll('img[data-pixel]')];
  if (reduce || !('IntersectionObserver' in window)) imgs.forEach((i) => i.classList.add('px-done'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const go = () => { try { pixelate(e.target); } catch (_) { e.target.classList.add('px-done'); } };
      e.target.complete ? go() : e.target.addEventListener('load', go, { once: true });
    }), { rootMargin: '0px 0px -8% 0px' });
    imgs.forEach((i) => io.observe(i));
  }

  /* ---------- 3. scroll-linked motion ---------- */
  const show = document.querySelector('.showcase'), track = show && show.querySelector('[data-track]');
  const ease = [...document.querySelectorAll('.feature .duo, .uba, .statbar')];
  const para = [...document.querySelectorAll('.portrait-wrap')];
  const scrub = () => {
    const vh = innerHeight;
    if (!reduce) {
      ease.forEach((el) => { const r = el.getBoundingClientRect(); el.style.setProperty('--e', clamp((vh - r.top) / (vh * 0.7)).toFixed(3)); });
      para.forEach((el) => { el.style.setProperty('--py', (clamp(scrollY / 700) * 46).toFixed(1) + 'px'); });
    }
  };
  let tick = false;
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; scrub(); }); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); scrub();

  /* theme toggle */
  document.querySelectorAll('.theme-toggle').forEach((b) => b.addEventListener('click', () => {
    const r = document.documentElement, next = r.dataset.theme === 'dark' ? 'light' : 'dark';
    r.dataset.theme = next; try { localStorage.setItem('theme', next); } catch (_) {}
  }));

  /* native scrolling is left alone on purpose: no wheel hijacking */

  /* ---------- back link: return to wherever the visitor came from ---------- */
  (() => {
    const base = location.href.slice(0, location.href.lastIndexOf('/') + 1);
    let prev = document.referrer;
    try { if (!prev) prev = sessionStorage.getItem('prevPage') || ''; sessionStorage.setItem('prevPage', location.href); } catch (_) {}
    if (!prev || prev === location.href || !prev.startsWith(base) || history.length < 2) return;
    const file = prev.slice(base.length).split(/[?#]/)[0];
    const label = !file || /^index/.test(file) ? 'Home' : /^projects/.test(file) ? 'All projects' : null;
    document.querySelectorAll('a.back').forEach((a) => {
      a.textContent = label ? '← Back to ' + (label === 'Home' ? 'home' : label.toLowerCase()) : '← Back';
      a.addEventListener('click', (e) => { e.preventDefault(); history.back(); });
    });
  })();

  /* ---------- scroll progress, card spotlight, staggered reveals ---------- */
  (() => {
    const bar = document.querySelector('.progress');
    if (bar) {
      let t = false;
      const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.setProperty('--p', h > 0 ? Math.min(1, scrollY / h) : 0); t = false; };
      addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
    }
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest && e.target.closest('.card,li.app'); if (!c) return;
      const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    if (reduce || !('IntersectionObserver' in window)) return;
    const sel = '.eyebrow,.head h2,.showcase .head,.relgrid .card,.morework .card,.exp li,.skgrp,.learnlist li,.edu,.about > *,.statbar > div,.techstrip,li.app,.appgrid > *';
    const els = [...document.querySelectorAll(sel)];
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => els.includes(c));
      el.style.setProperty('--d', Math.min(sibs.indexOf(el), 6) * 0.07 + 's');
      el.classList.add('rv'); io.observe(el);
    });
  })();

  /* ---------- click any screenshot to preview it ---------- */
  (() => {
    const bad = 'a *, header *, footer *, .bigicon, .micon, .lg, .portrait, .portrait-wrap *, .ico, .tk *, .lgo, .splash img, .hi *';
    const items = [...document.querySelectorAll('main img')].filter((i) => !i.closest('a') && !i.matches(bad) && !i.closest('.lg,.portrait-wrap,.techstrip,.skills') && /\/(shots|app-\d+|\w+)\.(jpg|png|webp)|shots\//.test(i.getAttribute('src') || '') && !/icon|logo|og\./.test(i.getAttribute('src') || ''));
    if (!items.length) return;
    items.forEach((i) => { i.classList.add('lbable'); i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', (i.alt || 'Screenshot') + ' (open larger preview)'); });
    let box, idx = 0, last;
    let Z = 1, X = 0, Y = 0;
    const apply = () => { if (!box) return; const im = box.querySelector('img'); im.style.transform = 'translate(' + X + 'px,' + Y + 'px) scale(' + Z + ')'; im.style.cursor = Z > 1 ? 'grab' : 'zoom-in'; box.querySelector('.zr').textContent = Math.round(Z * 100) + '%'; };
    const zoom = (z) => { Z = Math.max(1, Math.min(5, z)); if (Z === 1) { X = 0; Y = 0; } apply(); };
    const show = (n) => { Z = 1; X = 0; Y = 0; idx = (n + items.length) % items.length; const s = items[idx]; box.querySelector('img').src = s.currentSrc || s.src; apply(); box.querySelector('img').alt = s.alt; box.querySelector('figcaption').textContent = (s.alt || '') + (items.length > 1 ? '  ·  ' + (idx + 1) + ' / ' + items.length : ''); };
    const close = () => { if (!box) return; box.classList.remove('open'); document.body.style.overflow = ''; const b = box; box = null; setTimeout(() => b.remove(), 250); removeEventListener('keydown', key); last && last.focus && last.focus(); };
    const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === '+' || e.key === '=') zoom(Z + 0.5); else if (e.key === '-') zoom(Z - 0.5); else if (e.key === '0') zoom(1); else if (e.key === 'ArrowRight' && Z === 1) show(idx + 1); else if (e.key === 'ArrowLeft' && Z === 1) show(idx - 1); };
    const open = (n, from) => {
      last = from; box = document.createElement('div'); box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Image preview');
      box.innerHTML = '<button class="x" aria-label="Close preview">&times;</button><div class="zc" role="group" aria-label="Zoom"><button data-z="out" aria-label="Zoom out">&minus;</button><button data-z="reset" aria-label="Reset zoom" class="zr">100%</button><button data-z="in" aria-label="Zoom in">+</button></div>' + (items.length > 1 ? '<button class="pv" aria-label="Previous image">&#8592;</button><button class="nx" aria-label="Next image">&#8594;</button>' : '') + '<figure><img alt=""><figcaption></figcaption></figure>';
      document.body.append(box); document.body.style.overflow = 'hidden'; show(n);
      const im = box.querySelector('img'); let drag = null, moved = false, pts = new Map(), pd = 0;
      box.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
      im.addEventListener('dblclick', () => zoom(Z > 1 ? 1 : 2.5));
      im.addEventListener('pointerdown', (e) => { im.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); moved = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } else drag = { x: e.clientX - X, y: e.clientY - Y }; });
      im.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom(Z * d / pd); pd = d; moved = true; } else if (drag && Z > 1) { X = e.clientX - drag.x; Y = e.clientY - drag.y; moved = true; apply(); } });
      const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pd = 0; if (!pts.size) drag = null; };
      im.addEventListener('pointerup', up); im.addEventListener('pointercancel', up);
      box.addEventListener('click', (e) => { if (e.target.closest('[data-z]')) { const k = e.target.closest('[data-z]').dataset.z; zoom(k === 'in' ? Z + 0.5 : k === 'out' ? Z - 0.5 : 1); return; } if (e.target.closest('.pv')) show(idx - 1); else if (e.target.closest('.nx')) show(idx + 1); else if (!e.target.closest('img') && !e.target.closest('.zc')) close(); });
      addEventListener('keydown', key); requestAnimationFrame(() => box.classList.add('open')); box.querySelector('.x').focus();
    };
    document.addEventListener('click', (e) => { const w = e.target.closest('.shot,.screen,li,figure'); const img = e.target.tagName === 'IMG' ? e.target : w && w.querySelector('img'); const n = items.indexOf(img); if (n > -1) open(n, img); });
    document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && items.includes(document.activeElement)) { e.preventDefault(); open(items.indexOf(document.activeElement), document.activeElement); } });
  })();
})();
