/* ==========================================================================
   FIGMA LAB · Versión estilo Apple · Narrativa con scroll
   --------------------------------------------------------------------------
   Reutiliza las actividades de Studio (../studio/js) y añade:
   1. Hero con logotipo 3D (Three.js) que gira y se separa con el scroll
   2. Navegación translúcida que cambia de tono según la sección
   3. Titulares que se encienden, texto que se ilumina palabra a palabra y
      cifras que cuentan hacia arriba
   4. Escenas fijas (sticky) controladas por el scroll: evolución y capas
   5. Teléfono 3D que gira al entrar en pantalla
   6. Paradas para presentar con el teclado, notas del expositor y cronómetro
   ========================================================================== */
(function () {
  'use strict';
  const FL = window.FL;
  const { $, $$, clamp, esc, pad2, state, save, toast } = FL;
  const { CHAPTERS, NOTES } = window.FL_DATA;
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  html.classList.toggle('is-reduced', reduced);
  if (gsap && ST) gsap.registerPlugin(ST);
  const NAV_H = 48;

  // Notas propias de esta versión
  Object.assign(NOTES, {
    portada: {
      t: 1,
      say: ['Empieza con la página en la parte de arriba y baja despacio: el logotipo 3D gira y se separa en sus cinco piezas.', 'Frase de arranque: «Esta web la he hecho yo para explicaros Figma, y está diseñada como la página de un producto».', 'Explica el plan: ocho capítulos, actividades y un cuestionario final.'],
      ask: '¿Quién ha usado alguna vez Figma, Canva o una herramienta parecida?',
      demo: 'Arrastra el logotipo para girarlo. Usa → o ↓ en modo presentación (M) para avanzar parada a parada.'
    },
    stats: {
      t: 0.5,
      say: ['Resume la clase en cifras: 8 capítulos, unos 40 minutos y 15 actividades.', 'Y un solo archivo compartido: esa es la idea central de Figma.'],
      ask: '', demo: ''
    }
  });

  /* 1. HERO 3D ============================================================ */
  let hero3d = null;
  const heroStage = $('#heroStage');
  const heroFallback = $('#heroFallback');
  function setHeroFallback(p) {
    const svg = heroFallback.querySelector('svg');
    svg.style.transform = `rotateY(${-30 + p * 120}deg) rotateX(${10 - p * 20}deg) scale(${1 - p * 0.25})`;
  }
  if (FL.Logo3D && FL.Logo3D.webglOK() && !reduced) {
    FL.Logo3D.create(heroStage, { interactive: true, autoRotate: false, glossy: true, distance: 155 })
      .then((c) => { hero3d = c; c.setRotation(0.12, -0.55); c.resume(); heroScroll(heroProgress); })
      .catch(() => heroFallback.classList.add('is-on'));
  } else {
    heroFallback.classList.add('is-on');
    setHeroFallback(0);
  }
  let heroProgress = 0;
  function heroScroll(p) {
    heroProgress = p;
    if (hero3d) {
      hero3d.setRotation(0.12 - p * 0.4, -0.55 + p * 2.6);
      hero3d.setExplode(Math.sin(Math.PI * clamp(p * 1.15, 0, 1)) * 0.9);
    } else setHeroFallback(p);
    $('#heroCopy').style.cssText = `opacity:${1 - clamp(p * 2.2, 0, 1)};transform:translateY(${-p * 90}px) scale(${1 - p * 0.06})`;
    $('#heroFoot').style.cssText = `opacity:${1 - clamp(p * 3, 0, 1)};transform:translateY(${p * 60}px)`;
    heroStage.style.transform = `scale(${1 - p * 0.18})`;
  }
  // El render 3D solo funciona mientras el hero está en pantalla
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => en.forEach((e) => { if (hero3d) { if (e.isIntersecting) hero3d.resume(); else hero3d.pause(); } })).observe($('.hero'));
  }

  /* 2. NAVEGACIÓN ========================================================= */
  const sections = $$('main > section');
  const links = $$('#gnavLinks a');
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    $('#apBar').style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    // Tono de la barra según la sección que tiene debajo
    const under = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= NAV_H && r.bottom > NAV_H; });
    const theme = under ? under.dataset.theme : 'dark';
    document.body.dataset.nav = theme === 'dark' ? 'dark' : 'light';
    // Enlace activo
    let active = null;
    $$('.chapter[id]').forEach((c) => { if (c.getBoundingClientRect().top <= window.innerHeight * 0.4) active = c.id; });
    links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + active));
    updateHud();
  }
  window.addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });

  /* 3. TITULARES, TEXTO ILUMINADO Y CIFRAS ================================ */
  $$('[data-scrub-text]').forEach((p) => {
    p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
  });
  if (gsap && ST && !reduced) {
    // Hero
    ST.create({ trigger: '.hero', start: 'top top', end: 'bottom bottom', onUpdate: (s) => heroScroll(s.progress) });
    // Palabras de los titulares de capítulo
    $$('.ch-head').forEach((h) => {
      const words = $$('[data-word]', h);
      if (!words.length) return;
      ST.create({ trigger: h, start: 'top 75%', once: true, onEnter: () => words.forEach((w, i) => setTimeout(() => w.classList.add('is-lit'), i * 220)) });
    });
    // Texto que se ilumina palabra a palabra
    $$('[data-scrub-text]').forEach((p) => {
      const ws = $$('.w', p);
      ST.create({ trigger: p, start: 'top 85%', end: 'bottom 45%', onUpdate: (s) => { const n = Math.round(s.progress * ws.length); ws.forEach((w, i) => { w.style.opacity = i < n ? 1 : 0.18; }); } });
    });
    // Cifras
    $$('[data-count]').forEach((b) => {
      const target = Number(b.dataset.count), prefix = b.dataset.prefix || '';
      ST.create({ trigger: b, start: 'top 85%', once: true, onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: target, duration: 1.6, ease: 'power3.out', onUpdate: () => { b.textContent = prefix + Math.round(o.v); } }); } });
    });
    // Aparición suave de bloques y tarjetas
    gsap.utils.toArray('.tile, .ap-block .slide__head, .ap-block .slide__inner > :not(.slide__head)').forEach((el) => {
      gsap.from(el, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    // Ligero parallax en las tarjetas bento
    gsap.utils.toArray('.tile__browser, .tile__glyph').forEach((el) => {
      gsap.fromTo(el, { y: 30 }, { y: -30, ease: 'none', scrollTrigger: { trigger: el.closest('.tile'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* 4. ESCENAS FIJAS ===================================================== */
    const evo = $('#evoRange');
    if (evo) {
      ST.create({ trigger: '#pinEvo', start: `top ${NAV_H}px`, end: 'bottom bottom', onUpdate: (s) => {
        evo.value = clamp(s.progress * 1.08, 0, 1) * 4;
        evo.dispatchEvent(new Event('input'));
      } });
    }
    const sep = $('#l3dSep');
    if (sep) {
      let view = null;
      ST.create({ trigger: '#pinLayers', start: `top ${NAV_H}px`, end: 'bottom bottom', onUpdate: (s) => {
        const p = s.progress;
        const v = p < 0.08 ? 'front' : 'iso';
        if (v !== view) { view = v; const b = $(`[data-l3d-view="${v}"]`); if (b) b.click(); }
        sep.value = Math.round(clamp((p - 0.08) / 0.7, 0, 1) * 110);
        sep.dispatchEvent(new Event('input'));
      } });
    }
    /* 5. TELÉFONO 3D QUE GIRA AL ENTRAR ==================================== */
    if (FL.setPhoneRotation && $('#protoBlock')) {
      ST.create({ trigger: '#protoBlock', start: 'top bottom', end: 'center center', onUpdate: (s) => FL.setPhoneRotation(-60 * (1 - s.progress), 16 * (1 - s.progress)) });
    }
    ST.addEventListener('refresh', () => { computeStops(); FL.drawComponentLines && FL.drawComponentLines(); FL.drawNoodles && FL.drawNoodles(); });
    window.addEventListener('load', () => ST.refresh());
  } else {
    $$('[data-count]').forEach((b) => { b.textContent = (b.dataset.prefix || '') + b.dataset.count; });
    $$('.ch-head [data-word]').forEach((w) => w.classList.add('is-lit'));
  }

  /* Ganchos de las experiencias: se activan al entrar su bloque en pantalla */
  const SCROLL_DRIVEN = ['evolucion', 'capas-3d', 'portada', 'stats'];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const id = e.target.dataset.note;
      if (SCROLL_DRIVEN.includes(id)) return;
      const h = e.isIntersecting ? FL.hooks.enter[id] : FL.hooks.leave[id];
      if (h) h();
    }), { threshold: 0.3 });
    $$('.ap-block[data-note]').forEach((el) => io.observe(el));
  }

  /* 6. PARADAS, TECLADO Y MODO PRESENTACIÓN ============================== */
  let stops = [];
  function computeStops() {
    const list = [];
    $$('[data-stop], .pin[data-stops]').forEach((el) => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (el.classList.contains('pin')) {
        const n = Number(el.dataset.stops);
        const range = el.offsetHeight - (window.innerHeight - NAV_H);
        for (let i = 0; i < n; i++) list.push({ y: Math.round(top - NAV_H + range * (i / (n - 1)) * 0.93 + (i === 0 ? 2 : 0)), note: el.dataset.note, label: `${el.dataset.label} · ${i + 1}/${n}` });
      } else if (el.id === 'heroCopy') {
        list.push({ y: 0, note: el.dataset.note, label: el.dataset.label });
      } else {
        list.push({ y: Math.max(0, Math.round(top - NAV_H - 24)), note: el.dataset.note, label: el.dataset.label });
      }
    });
    stops = list.sort((a, b) => a.y - b.y).filter((s, i, arr) => i === 0 || s.y - arr[i - 1].y > 4);
    updateHud();
  }
  function currentStop() {
    const y = window.scrollY + 8;
    let idx = 0;
    stops.forEach((s, i) => { if (s.y <= y) idx = i; });
    return idx;
  }
  let scrollTween = null;
  function goStop(i) {
    i = clamp(i, 0, stops.length - 1);
    const target = stops[i].y;
    if (scrollTween) scrollTween.kill();
    if (!gsap || reduced) { window.scrollTo(0, target); return; }
    const start = window.scrollY, dy = target - start, o = { t: 0 };
    scrollTween = gsap.to(o, { t: 1, duration: clamp(Math.abs(dy) / 1600, 0.6, 1.5), ease: 'power3.inOut', onUpdate: () => window.scrollTo(0, start + dy * o.t), onComplete: () => { scrollTween = null; renderPopup(); } });
  }
  const next = () => goStop(currentStop() + 1);
  const prev = () => { const c = currentStop(); goStop(window.scrollY > stops[c].y + 12 ? c : c - 1); };
  function updateHud() {
    if (!stops.length) return;
    const c = currentStop();
    $('#hudCount').textContent = (c + 1) + ' / ' + stops.length;
    $('#hudLabel').textContent = stops[c].label;
    if (c !== lastStop) { lastStop = c; renderPopup(); }
  }
  let lastStop = -1;
  function setPresenting(on) {
    document.body.classList.toggle('is-presenting', on);
    $('#presentBtn').textContent = on ? 'Salir' : 'Presentar';
    if (on) { toast('Modo presentación: → y ↓ avanzan, ← y ↑ retroceden, N abre las notas.'); if (window.scrollY < 10) goStop(0); }
  }
  $('#presentBtn').addEventListener('click', () => setPresenting(!document.body.classList.contains('is-presenting')));
  $('#hudExit').addEventListener('click', () => setPresenting(false));
  document.addEventListener('mousemove', (e) => document.body.classList.toggle('show-nav', e.clientY < 70));

  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  function onKey(e) {
    const t = e.target;
    if (e.key === 'Escape') { if (typing(t)) t.blur(); else setPresenting(false); return; }
    if (typing(t) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (t.closest && t.closest('#sim')) return; // el editor educativo gestiona sus teclas
    const presenting = document.body.classList.contains('is-presenting');
    switch (e.key) {
      case 'ArrowRight': e.preventDefault(); next(); break;
      case 'ArrowLeft': e.preventDefault(); prev(); break;
      case 'ArrowDown': case 'PageDown': if (presenting) { e.preventDefault(); next(); } break;
      case 'ArrowUp': case 'PageUp': if (presenting) { e.preventDefault(); prev(); } break;
      case ' ': if (presenting && !t.closest('button')) { e.preventDefault(); next(); } break;
      case 'Home': if (presenting) { e.preventDefault(); goStop(0); } break;
      case 'End': if (presenting) { e.preventDefault(); goStop(stops.length - 1); } break;
      case 'm': case 'M': setPresenting(!presenting); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'n': case 'N': openPopup(); break;
      default: break;
    }
  }
  document.addEventListener('keydown', onKey);

  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    try {
      if (!d.fullscreenElement && !d.webkitFullscreenElement) { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => toast('Pantalla completa no disponible. Prueba con F11.')); }
      else (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } catch (err) { toast('Pantalla completa no disponible.'); }
  }
  $('#fsBtn').addEventListener('click', toggleFullscreen);

  /* Notas del expositor en otra ventana + cronómetro */
  const elapsed = () => state.timer.elapsed + (state.timer.startedAt ? Date.now() - state.timer.startedAt : 0);
  const fmt = (ms) => { const s = Math.floor(ms / 1000); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
  function toggleTimer() {
    if (state.timer.startedAt) { state.timer.elapsed += Date.now() - state.timer.startedAt; state.timer.startedAt = null; } else state.timer.startedAt = Date.now();
    save(); tickTimer();
  }
  let popup = null;
  const popupAlive = () => popup && !popup.closed;
  const POPUP_CSS = `*{box-sizing:border-box}body{margin:0;background:#000;color:#F5F5F7;font:17px/1.47 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Segoe UI",sans-serif;height:100vh;display:grid;grid-template-rows:auto 1fr auto;letter-spacing:-.02em}
    header,footer{display:flex;align-items:center;gap:14px;padding:14px 20px;background:#1D1D1F}#pn-count{color:#A1A1A6;font-variant-numeric:tabular-nums}#pn-title{font-weight:600}
    #pn-timer{margin-left:auto;font:600 34px -apple-system,Inter,sans-serif;font-variant-numeric:tabular-nums}#pn-timer.run{color:#30D158}
    main{display:grid;grid-template-columns:1.5fr 1fr;gap:20px;padding:20px;min-height:0}#pn-notes{overflow:auto}
    h2{font-size:30px;margin:0 0 10px;letter-spacing:-.02em}.meta{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}.meta span{font-size:13px;padding:3px 10px;border-radius:99px;background:#2A2A2D;color:#A1A1A6}.meta .t{color:#30D158}
    .blk{padding:14px 16px;border-radius:16px;background:#1D1D1F;margin-bottom:12px}.blk>p:first-child{margin:0 0 6px;font-size:12px;font-weight:600;color:#86868B;text-transform:uppercase;letter-spacing:.04em}.blk ul{margin:0;padding-left:20px}.ask{box-shadow:inset 3px 0 #2997FF}.demo{box-shadow:inset 3px 0 #FF7262}
    aside .k{font-size:12px;font-weight:600;color:#86868B;text-transform:uppercase;letter-spacing:.04em;margin:0 0 6px}#pn-next{font-size:22px;font-weight:600;margin:0 0 12px}#pn-next-say{color:#A1A1A6}
    button{font:inherit;color:#fff;background:#2A2A2D;border:0;border-radius:980px;padding:10px 18px;cursor:pointer}button:hover{background:#3A3A3D}.primary{background:#0071E3}.primary:hover{background:#0077ED}`;
  function openPopup() {
    const w = window.open('', 'figmalab-apple-notas', 'width=1100,height=720');
    if (!w) { toast('El navegador bloqueó la ventana. Permite las ventanas emergentes para este sitio.'); return; }
    popup = w;
    try {
      const d = popup.document;
      d.open();
      d.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Notas · Figma Lab</title><style>${POPUP_CSS}</style></head><body>
        <header><span id="pn-count"></span><span id="pn-title"></span><span id="pn-timer">00:00</span></header>
        <main><section id="pn-notes"></section><aside><p class="k">Siguiente parada</p><p id="pn-next"></p><p id="pn-next-say"></p></aside></main>
        <footer><button id="pn-prev">← Anterior</button><button id="pn-next-btn" class="primary">Siguiente →</button><button id="pn-timer-btn">Pausar</button><button id="pn-timer-reset">Reiniciar tiempo</button></footer></body></html>`);
      d.close();
      d.getElementById('pn-prev').addEventListener('click', prev);
      d.getElementById('pn-next-btn').addEventListener('click', next);
      d.getElementById('pn-timer-btn').addEventListener('click', toggleTimer);
      d.getElementById('pn-timer-reset').addEventListener('click', () => { state.timer = { elapsed: 0, startedAt: null }; save(); tickTimer(); });
      d.addEventListener('keydown', (e) => { if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) next(); if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) prev(); });
      if (!state.timer.startedAt && state.timer.elapsed === 0) { state.timer.startedAt = Date.now(); save(); }
      renderPopup(); tickTimer(); popup.focus();
      toast('Notas abiertas: arrastra esa ventana a tu pantalla.');
    } catch (err) { toast('No se pudo preparar la ventana de notas.'); }
  }
  function notesFor(id) {
    const n = NOTES[id] || { t: 0, say: [], ask: '', demo: '' };
    const list = (a) => '<ul>' + a.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
    return `<div class="meta"><span class="t">Tiempo orientativo: ${String(n.t).replace('.', ',')} min</span></div>
      <div class="blk"><p>Qué decir</p>${list(n.say)}</div>
      ${n.ask ? `<div class="blk ask"><p>Pregunta a la clase</p>${esc(n.ask)}</div>` : ''}
      ${n.demo ? `<div class="blk demo"><p>Demostración</p>${esc(n.demo)}</div>` : ''}`;
  }
  function renderPopup() {
    if (!popupAlive() || !stops.length) return;
    try {
      const d = popup.document, c = currentStop(), s = stops[c], nx = stops[c + 1];
      d.getElementById('pn-count').textContent = (c + 1) + ' / ' + stops.length;
      d.getElementById('pn-title').textContent = s.label;
      d.getElementById('pn-notes').innerHTML = `<h2>${esc(s.label)}</h2>` + notesFor(s.note);
      d.getElementById('pn-next').textContent = nx ? nx.label : 'Fin de la presentación';
      d.getElementById('pn-next-say').textContent = nx && NOTES[nx.note] && NOTES[nx.note].say[0] ? NOTES[nx.note].say[0] : '';
    } catch (err) { /* ventana no lista */ }
  }
  function tickTimer() {
    if (!popupAlive()) return;
    try {
      const d = popup.document;
      d.getElementById('pn-timer').textContent = fmt(elapsed());
      d.getElementById('pn-timer').className = state.timer.startedAt ? 'run' : '';
      d.getElementById('pn-timer-btn').textContent = state.timer.startedAt ? 'Pausar' : 'Iniciar';
    } catch (err) { /* nada */ }
  }
  setInterval(tickTimer, 1000);
  $('#notesBtn').addEventListener('click', openPopup);

  /* Varios */
  const nameEl = $('#presenterName');
  if (nameEl) {
    if (state.presenterName) nameEl.textContent = state.presenterName;
    nameEl.addEventListener('input', () => { state.presenterName = nameEl.textContent.trim(); save(); });
    nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameEl.blur(); } });
  }
  // Botones de las actividades que en otras versiones navegan entre diapositivas
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); goStop(Number(g.dataset.goto) === 0 ? 0 : 1); }
  });
  window.addEventListener('resize', () => { clearTimeout(window.__apR); window.__apR = setTimeout(() => { computeStops(); ST && ST.refresh(); }, 200); });

  /* Escenas fijas: el contenido se escala para caber entero en la altura de la
     ventana (en portátiles de poca altura se cortaban el título y los paneles) */
  function fitPins() {
    $$('.pin__sticky > .slide__inner').forEach((inner) => {
      const box = inner.parentElement;
      if (getComputedStyle(box).position !== 'sticky') { inner.style.zoom = ''; return; }
      inner.style.zoom = '';
      const avail = box.clientHeight - 24;
      const need = inner.scrollHeight;
      if (need > avail) inner.style.zoom = Math.max(0.5, avail / need).toFixed(3);
    });
  }
  fitPins();
  window.addEventListener('resize', fitPins);
  window.addEventListener('load', fitPins);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPins);

  computeStops();
  onScroll();
  FL.Apple = { goStop, next, prev, get stops() { return stops; }, setPresenting, currentStop };
})();
