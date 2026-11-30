/* ==========================================================================
   FIGMA LAB STUDIO · Editor, lienzo infinito y modos
   --------------------------------------------------------------------------
   Índice
   1.  Preferencias (movimiento reducido, rendimiento)
   2.  Distribución de frames y secciones sobre el lienzo
   3.  Cámara: transformaciones, ajuste y vuelos animados
   4.  Superposición: etiquetas, selección, guías, cursores y comentarios
   5.  Minimapa y controles de zoom
   6.  Paneles: páginas, capas, recursos y propiedades contextuales
   7.  Navegación entre frames y ganchos de las experiencias
   8.  Entrada: puntero, rueda, teclado y herramientas
   9.  Modos Editor / Presentación, pantalla completa y menú
   10. Notas del expositor en otra ventana y cronómetro
   11. Intro cinematográfica
   12. Arranque
   ========================================================================== */
(function () {
  'use strict';
  const FL = window.FL;
  const { CHAPTERS, NOTES } = window.FL_DATA;
  const { $, $$, clamp, esc, icon, pad2, state, save, toast, storage } = FL;
  const gsap = window.gsap;
  const html = document.documentElement;

  /* 1. PREFERENCIAS ======================================================= */
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => html.classList.contains('is-reduced');
  function applyPrefs() {
    html.classList.toggle('is-reduced', mqReduced.matches);
    html.classList.toggle('is-perf', !!state.perf);
    const pt = $('#perfToggle span');
    if (pt) pt.textContent = 'Modo rendimiento: ' + (state.perf ? 'activado' : 'desactivado');
    const wt = $('#wheelToggle span');
    if (wt) wt.textContent = 'Rueda del ratón: ' + ({ auto: 'automático', zoom: 'zoom', pan: 'desplazar' }[state.wheel] || 'automático');
  }
  mqReduced.addEventListener && mqReduced.addEventListener('change', applyPrefs);

  /* 2. DISTRIBUCIÓN ======================================================= */
  const FW = 1920, FH = 1080, GX = 180, GY = 460;
  const canvas = $('#canvas');
  const world = $('#world');
  const FRAMES = $$('.frame', world).map((el, i) => ({
    el, i, id: el.dataset.id, chapter: Number(el.dataset.chapter), title: el.dataset.title, x: 0, y: 0, w: FW, h: FH
  }));
  const N = FRAMES.length;
  const SECTIONS = CHAPTERS.map((c) => ({ ch: c, frames: FRAMES.filter((f) => f.chapter === c.n) }));
  // Dos columnas de secciones (capítulos 0–4 y 5–8) para que la vista general aproveche la pantalla 16:9
  const COLW = 4 * FW + 3 * GX + 900;
  SECTIONS.forEach((s, idx) => {
    const colIdx = idx < 5 ? 0 : 1, row = idx < 5 ? idx : idx - 5;
    const ox = colIdx * COLW;
    s.frames.forEach((f, col) => {
      f.x = ox + col * (FW + GX); f.y = row * (FH + GY);
      Object.assign(f.el.style, { left: f.x + 'px', top: f.y + 'px', width: FW + 'px', height: FH + 'px' });
    });
    const n = s.frames.length;
    s.rect = { x: ox - 110, y: s.frames[0].y - 170, w: n * FW + (n - 1) * GX + 220, h: FH + 280 };
    const sec = document.createElement('div');
    sec.className = 'world-section';
    Object.assign(sec.style, { left: s.rect.x + 'px', top: s.rect.y + 'px', width: s.rect.w + 'px', height: s.rect.h + 'px', '--c': s.ch.color });
    world.insertBefore(sec, world.firstChild);
    s.el = sec;
  });
  const BOUNDS = (() => {
    const xs = SECTIONS.map((s) => s.rect), x = Math.min(...xs.map((r) => r.x)), y = Math.min(...xs.map((r) => r.y));
    return { x, y, w: Math.max(...xs.map((r) => r.x + r.w)) - x, h: Math.max(...xs.map((r) => r.y + r.h)) - y };
  })();
  const frameById = (id) => FRAMES.find((f) => f.id === id);
  const frameOf = (el) => { const f = el && el.closest && el.closest('.frame'); return f ? FRAMES.find((x) => x.el === f) : null; };

  /* 3. CÁMARA ============================================================= */
  const cam = { x: 0, y: 0, z: 0.1 };
  let camTween = null;
  let moveTimer = null;
  const view = () => ({ w: canvas.clientWidth, h: canvas.clientHeight });

  function applyCam() {
    world.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.z})`;
    $('#zoomPct').textContent = Math.round(cam.z * 100) + '%';
    world.classList.add('is-moving');
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => world.classList.remove('is-moving'), 160); // re-rasteriza el texto nítido
    scheduleOverlay();
  }
  function zoomAt(sx, sy, factor) {
    const z = clamp(cam.z * factor, 0.02, 4);
    const wx = (sx - cam.x) / cam.z, wy = (sy - cam.y) / cam.z;
    cam.x = sx - wx * z; cam.y = sy - wy * z; cam.z = z;
    applyCam();
  }
  function fitTarget(r, pad) {
    const v = view();
    const p = pad == null ? 64 : pad;
    // En modo Editor se reserva espacio abajo para la barra de herramientas flotante
    const pb = state.mode === 'present' ? p : p + 44, pt = state.mode === 'present' ? p : p + 8;
    const z = Math.min((v.w - p * 2) / r.w, (v.h - pt - pb) / r.h);
    return { z, x: v.w / 2 - (r.x + r.w / 2) * z, y: pt + (v.h - pt - pb) / 2 - (r.y + r.h / 2) * z };
  }
  /* Vuelo de cámara: interpola el centro y el zoom en escala logarítmica,
     alejándose un poco a mitad de camino si el salto es largo. */
  function flyTo(t, opts = {}) {
    if (camTween) camTween.kill();
    const v = view();
    const c0 = { x: (v.w / 2 - cam.x) / cam.z, y: (v.h / 2 - cam.y) / cam.z, lz: Math.log(cam.z) };
    const c1 = { x: (v.w / 2 - t.x) / t.z, y: (v.h / 2 - t.y) / t.z, lz: Math.log(t.z) };
    const dist = Math.hypot(c1.x - c0.x, c1.y - c0.y) * Math.min(cam.z, t.z);
    const bump = opts.bump != null ? opts.bump : clamp(dist / Math.max(v.w, v.h), 0, 1.6) * 0.55;
    const dur = opts.duration != null ? opts.duration : clamp(0.55 + dist / 3500, 0.6, 1.25);
    if (!gsap || isReduced() || dur === 0) { Object.assign(cam, t); applyCam(); opts.done && opts.done(); return; }
    const p = { t: 0 };
    camTween = gsap.to(p, {
      t: 1, duration: dur, ease: opts.ease || 'power3.inOut',
      onUpdate() {
        const k = p.t;
        const lz = c0.lz + (c1.lz - c0.lz) * k - bump * Math.sin(Math.PI * k);
        const z = Math.exp(lz);
        const cx = c0.x + (c1.x - c0.x) * k, cy = c0.y + (c1.y - c0.y) * k;
        cam.z = z; cam.x = v.w / 2 - cx * z; cam.y = v.h / 2 - cy * z;
        applyCam();
      },
      onComplete() { camTween = null; opts.done && opts.done(); }
    });
  }
  const framePad = () => (state.mode === 'present' ? 0 : 56);
  function focusFrame(f, opts) { flyTo(fitTarget(f, framePad()), opts); }
  function overview(opts) { select(null); flyTo(fitTarget(BOUNDS, 80), opts); }

  /* 4. SUPERPOSICIÓN ====================================================== */
  const toScreen = (wx, wy) => ({ x: wx * cam.z + cam.x, y: wy * cam.z + cam.y });
  let overlayRaf = 0;
  function scheduleOverlay() { if (!overlayRaf) overlayRaf = requestAnimationFrame(() => { overlayRaf = 0; renderOverlay(); }); }

  const labelsEl = $('#frameLabels');
  labelsEl.innerHTML =
    SECTIONS.map((s, i) => `<button type="button" class="ov-section" data-sec="${i}" style="--c:${s.ch.color}"><b>${s.ch.n === 0 ? 'Portada' : pad2(s.ch.n) + ' · ' + esc(s.ch.title)}</b><span>${s.ch.time} min</span></button>`).join('') +
    FRAMES.map((f) => `<button type="button" class="ov-frame" data-frame="${f.i}"><svg class="ic"><use href="#i-frame"/></svg>${esc(f.title)}</button>`).join('');
  const secLabels = $$('.ov-section', labelsEl), frameLabels = $$('.ov-frame', labelsEl);
  labelsEl.addEventListener('click', (e) => {
    if (suppressLabelClick || spaceDown || tool === 'hand') { e.preventDefault(); return; }
    if (e.detail) e.target.closest('button') && e.target.closest('button').blur();
    const fb = e.target.closest('[data-frame]');
    if (fb) { const f = FRAMES[Number(fb.dataset.frame)]; goTo(f.i); return; }
    const sb = e.target.closest('[data-sec]');
    if (sb) { const s = SECTIONS[Number(sb.dataset.sec)]; select(null); flyTo(fitTarget(s.rect, 48)); setPage(s.ch.n); }
  });

  function renderOverlay() {
    SECTIONS.forEach((s, i) => {
      const p = toScreen(s.rect.x, s.rect.y);
      secLabels[i].style.transform = `translate(${p.x + 10}px, ${p.y + 10}px)`;
      secLabels[i].style.opacity = cam.z < 0.025 ? 0 : 1;
    });
    FRAMES.forEach((f, i) => {
      const p = toScreen(f.x, f.y);
      const l = frameLabels[i];
      l.style.transform = `translate(${p.x}px, ${p.y - 22}px)`;
      l.style.maxWidth = Math.max(40, f.w * cam.z) + 'px';
      l.classList.toggle('is-active', i === current);
      l.classList.toggle('is-selected', selection.frame === f && !selection.el);
    });
    renderSelection();
    renderCursors();
    positionPins();
    drawMinimap();
  }

  /* Selección: frame o capa dentro del frame */
  const selection = { frame: null, el: null };
  const selBox = $('#sel'), hoverBox = $('#hover'), guides = $('#guides');
  function canvasRect() { return canvas.getBoundingClientRect(); }
  function boxFor(el) {
    const c = canvasRect(), r = el.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  }
  function renderSelection() {
    const target = selection.el || (selection.frame && selection.frame.el);
    if (!target || state.mode === 'present') { selBox.hidden = true; guides.innerHTML = ''; return; }
    const b = boxFor(target);
    selBox.hidden = false;
    Object.assign(selBox.style, { transform: `translate(${b.x}px, ${b.y}px)`, width: b.w + 'px', height: b.h + 'px' });
    $('#selSize').textContent = `${Math.round(target.offsetWidth)} × ${Math.round(target.offsetHeight)}`;
    selBox.classList.toggle('is-frame', !selection.el);
    // Guías de medida: distancias del elemento a los bordes de su frame
    if (selection.el && selection.frame) {
      const fb = boxFor(selection.frame.el);
      const k = fb.w / FW;
      const d = { left: (b.x - fb.x) / k, right: (fb.x + fb.w - b.x - b.w) / k, top: (b.y - fb.y) / k, bottom: (fb.y + fb.h - b.y - b.h) / k };
      const cy = b.y + b.h / 2, cx = b.x + b.w / 2;
      guides.innerHTML = [
        `<i class="g-h" style="left:${fb.x}px;top:${cy}px;width:${b.x - fb.x}px"></i><span class="g-l" style="left:${(fb.x + b.x) / 2}px;top:${cy}px">${Math.round(d.left)}</span>`,
        `<i class="g-h" style="left:${b.x + b.w}px;top:${cy}px;width:${fb.x + fb.w - b.x - b.w}px"></i><span class="g-l" style="left:${(b.x + b.w + fb.x + fb.w) / 2}px;top:${cy}px">${Math.round(d.right)}</span>`,
        `<i class="g-v" style="left:${cx}px;top:${fb.y}px;height:${b.y - fb.y}px"></i><span class="g-l" style="left:${cx}px;top:${(fb.y + b.y) / 2}px">${Math.round(d.top)}</span>`,
        `<i class="g-v" style="left:${cx}px;top:${b.y + b.h}px;height:${fb.y + fb.h - b.y - b.h}px"></i><span class="g-l" style="left:${cx}px;top:${(b.y + b.h + fb.y + fb.h) / 2}px">${Math.round(d.bottom)}</span>`
      ].join('');
    } else guides.innerHTML = '';
  }
  function select(frame, el) {
    selection.frame = frame || null;
    selection.el = el || null;
    if (frame) setPage(frame.chapter);
    renderLayers();
    renderProps();
    scheduleOverlay();
    if (el && gsap && !isReduced()) gsap.fromTo(selBox, { scale: 1.015 }, { scale: 1, duration: 0.25, ease: 'power2.out' });
  }

  /* Capas automáticas de un frame (para el panel de capas y la selección) */
  const LAYER_NAMES = {
    'slide__head': 'Encabezado', 'bento': 'Bento grid', 'split': 'Columnas', 'ba': 'Antes / Con Figma', 'who': 'Perfiles',
    'examples': 'Ejemplos', 'pros-cons': 'Ventajas y limitaciones', 'uiux': 'UI frente a UX', 'classify': 'Reto ¿UI o UX?',
    'compare': 'Comparativa A / B', 'sim-concepts': 'Conceptos', 'sim': 'Editor educativo', 'cmp-demo': 'Componente e instancias',
    'al-demo': 'Auto Layout', 'fid': 'Fidelidad', 'pipeline': 'Flujo de trabajo', 'map-table-wrap': 'Tabla de equivalencias',
    'warning': 'Aviso importante', 'ws': 'Pasos del taller', 'ws-top': 'Progreso', 'quiz': 'Cuestionario', 'refs-layout': 'Cierre y fuentes',
    'title': 'Título', 'lead': 'Entradilla', 'kicker': 'Etiqueta de capítulo'
  };
  function layersOf(f) {
    if (f._layers) return f._layers;
    const inner = $('.slide__inner', f.el) || $('.frame__content', f.el);
    const out = [];
    const nameFor = (el) => el.dataset.layerName || LAYER_NAMES[el.classList[0]] || (el.getAttribute('aria-label')) || (el.tagName === 'HEADER' ? 'Encabezado' : el.classList[0] || el.tagName.toLowerCase());
    const add = (el, depth) => {
      if (!el || el.offsetWidth === 0 || el.classList.contains('bignum')) return;
      out.push({ el, depth, name: nameFor(el), kind: /^H[1-6]$|^P$/.test(el.tagName) ? 'text' : (getComputedStyle(el).display.includes('flex') || getComputedStyle(el).display.includes('grid')) ? 'auto' : 'frame' });
    };
    [...inner.children].forEach((c) => {
      add(c, 0);
      if (c.classList.contains('slide__head')) [...c.children].forEach((k) => add(k, 1));
    });
    $$('[data-layer-name]', inner).forEach((el) => { if (!out.some((o) => o.el === el)) add(el, 1); });
    f._layers = out;
    return out;
  }
  function layerAt(f, clientX, clientY) {
    const hits = layersOf(f).filter((l) => { const r = l.el.getBoundingClientRect(); return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom; });
    return hits.length ? hits.sort((a, b) => b.depth - a.depth)[0] : null;
  }

  /* Cursores colaborativos simulados (solo en modo Editor) */
  const PEOPLE = {
    ana: { name: 'Ana · Diseño (simulado)', color: '#A259FF', x: 0, y: 0 },
    leo: { name: 'Leo · Desarrollo (simulado)', color: '#0FA3E0', x: 0, y: 0 }
  };
  $('#cursors').innerHTML = Object.entries(PEOPLE).map(([k, p]) => `<span class="cursor ov-cursor" data-person="${k}" style="--c:${p.color}"><svg><use href="#i-cursor-fill"/></svg><span>${esc(p.name.split(' (')[0])}</span></span>`).join('');
  function renderCursors() {
    $$('.ov-cursor').forEach((el) => {
      const p = PEOPLE[el.dataset.person];
      const s = toScreen(p.x, p.y);
      el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
  }
  let wanderTimer = null;
  function wander() {
    clearTimeout(wanderTimer);
    if (!gsap || state.mode === 'present' || isReduced() || html.classList.contains('is-perf')) return;
    Object.values(PEOPLE).forEach((p, i) => {
      const f = FRAMES[clamp(current + (i === 0 ? 0 : 1), 0, N - 1)];
      gsap.to(p, { x: f.x + FW * (0.2 + Math.random() * 0.6), y: f.y + FH * (0.25 + Math.random() * 0.55), duration: 2.4 + Math.random() * 1.5, ease: 'power1.inOut', onUpdate: scheduleOverlay });
    });
    wanderTimer = setTimeout(wander, 4200);
  }
  function placePeople() {
    Object.values(PEOPLE).forEach((p, i) => { const f = FRAMES[clamp(current + i, 0, N - 1)]; p.x = f.x + FW * 0.7; p.y = f.y + FH * (0.3 + i * 0.3); });
  }
  $('#avatars').addEventListener('click', (e) => {
    const b = e.target.closest('[data-follow]'); if (!b) return;
    const p = PEOPLE[b.dataset.follow];
    flyTo({ z: 0.55, x: view().w / 2 - p.x * 0.55, y: view().h / 2 - p.y * 0.55 });
    toast(p.name + ': su cursor está programado para la demostración.');
  });

  /* Comentarios del lienzo (herramienta C) */
  if (!Array.isArray(state.pins)) state.pins = [];
  // Los comentarios se regeneran solo cuando cambian; en cada fotograma solo se recolocan
  function renderPins() {
    $('#pins').innerHTML = state.pins.map((p, i) => `<div class="ov-pin${p.open ? ' is-open' : ''}" data-pin="${i}">
        <button type="button" class="ov-pin__dot" data-pin-toggle="${i}" aria-label="Comentario ${i + 1}">${i + 1}</button>
        ${p.open ? `<div class="ov-pin__bubble">${p.text ? `<p>${esc(p.text)}</p><button type="button" data-pin-del="${i}">Eliminar</button>` : `<form data-pin-form="${i}"><input type="text" maxlength="140" placeholder="Escribe un comentario…" aria-label="Comentario"><button type="submit">Publicar</button></form>`}</div>` : ''}
      </div>`).join('');
    positionPins();
    const pending = $('#pins form input');
    if (pending) pending.focus({ preventScroll: true });
  }
  function positionPins() {
    $$('#pins .ov-pin').forEach((el) => {
      const p = state.pins[Number(el.dataset.pin)];
      if (!p) return;
      const s = toScreen(p.x, p.y);
      el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
  }
  $('#pins').addEventListener('click', (e) => {
    const t = e.target.closest('[data-pin-toggle]');
    if (t) { const p = state.pins[Number(t.dataset.pinToggle)]; p.open = !p.open; save(); renderPins(); return; }
    const d = e.target.closest('[data-pin-del]');
    if (d) { state.pins.splice(Number(d.dataset.pinDel), 1); save(); renderPins(); }
  });
  $('#pins').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target.closest('[data-pin-form]'); const p = state.pins[Number(f.dataset.pinForm)];
    const v = f.querySelector('input').value.trim();
    if (!v) { state.pins.splice(Number(f.dataset.pinForm), 1); } else { p.text = v; p.open = true; }
    save(); renderPins(); setTool('move');
  });
  function addPin(wx, wy) {
    state.pins.forEach((p) => { p.open = false; });
    state.pins = state.pins.filter((p) => p.text);
    state.pins.push({ x: wx, y: wy, text: '', open: true });
    save(); renderPins();
  }

  /* 5. MINIMAPA Y ZOOM =================================================== */
  const mm = $('#minimap'), mctx = mm.getContext('2d');
  const MM = { pad: 8 };
  function mmScale() { return Math.min((mm.width - MM.pad * 2) / BOUNDS.w, (mm.height - MM.pad * 2) / BOUNDS.h); }
  function drawMinimap() {
    if (!$('#uiZoom').classList.contains('is-mm')) return;
    const k = mmScale(), ox = MM.pad - BOUNDS.x * k, oy = MM.pad - BOUNDS.y * k;
    mctx.clearRect(0, 0, mm.width, mm.height);
    SECTIONS.forEach((s) => { mctx.fillStyle = 'rgba(255,255,255,.05)'; mctx.fillRect(ox + s.rect.x * k, oy + s.rect.y * k, s.rect.w * k, s.rect.h * k); });
    FRAMES.forEach((f, i) => {
      mctx.fillStyle = i === current ? '#0D99FF' : (f.el.dataset.theme === 'ink' ? '#3A3A3A' : '#D9D9D9');
      mctx.fillRect(ox + f.x * k, oy + f.y * k, f.w * k, f.h * k);
    });
    const v = view();
    const vx = (-cam.x / cam.z), vy = (-cam.y / cam.z);
    mctx.strokeStyle = '#0D99FF'; mctx.lineWidth = 1.5;
    mctx.strokeRect(ox + vx * k, oy + vy * k, (v.w / cam.z) * k, (v.h / cam.z) * k);
  }
  function minimapTo(e) {
    const r = mm.getBoundingClientRect(), k = mmScale();
    const mx = (e.clientX - r.left) * (mm.width / r.width), my = (e.clientY - r.top) * (mm.height / r.height);
    const wx = (mx - MM.pad) / k + BOUNDS.x, wy = (my - MM.pad) / k + BOUNDS.y;
    const v = view();
    cam.x = v.w / 2 - wx * cam.z; cam.y = v.h / 2 - wy * cam.z; applyCam();
  }
  let mmDrag = false;
  mm.addEventListener('pointerdown', (e) => { mmDrag = true; mm.setPointerCapture(e.pointerId); if (camTween) camTween.kill(); minimapTo(e); });
  mm.addEventListener('pointermove', (e) => { if (mmDrag) minimapTo(e); });
  mm.addEventListener('pointerup', () => { mmDrag = false; });
  const centerZoom = (f) => { const v = view(); zoomAt(v.w / 2, v.h / 2, f); };
  $('#zoomIn').addEventListener('click', () => centerZoom(1.25));
  $('#zoomOut').addEventListener('click', () => centerZoom(0.8));
  $('#zoomPct').addEventListener('click', () => { const v = view(); const k = 1 / cam.z; flyTo({ z: 1, x: v.w / 2 - ((v.w / 2 - cam.x) / cam.z), y: v.h / 2 - ((v.h / 2 - cam.y) / cam.z) }, { bump: 0 }); return k; });
  $('#zoomFit').addEventListener('click', () => focusFrame(selection.frame || FRAMES[current]));
  $('#zoomAll').addEventListener('click', () => overview());
  function setMinimap(on) {
    state.minimap = on; save();
    $('#uiZoom').classList.toggle('is-mm', on);
    $('#mmToggle').setAttribute('aria-pressed', String(on));
    if (on) drawMinimap();
  }
  $('#mmToggle').addEventListener('click', () => setMinimap(!state.minimap));

  /* 6. PANELES =========================================================== */
  let page = 0;
  function setPage(n) {
    if (page === n) return;
    page = n;
    renderPages();
    renderLayers();
  }
  function renderPages() {
    $('#pagesMeta').textContent = `${CHAPTERS.length} · ${CHAPTERS.reduce((a, c) => a + c.time, 0)} min`;
    $('#pages').innerHTML = CHAPTERS.map((c) => `<li><button type="button" class="${c.n === page ? 'is-active' : ''}" data-page="${c.n}">
      <span class="ui-pages__dot" style="--c:${c.color}"></span><span class="ui-pages__name">${c.n === 0 ? 'Portada' : pad2(c.n) + ' · ' + esc(c.title)}</span><span class="ui-pages__time">${c.time}′</span></button></li>`).join('');
  }
  $('#pages').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]'); if (!b) return;
    const s = SECTIONS[Number(b.dataset.page)];
    setPage(s.ch.n);
    if (s.frames.length === 1) goTo(s.frames[0].i);
    else { select(null); flyTo(fitTarget(s.rect, 48)); }
  });
  function renderLayers() {
    const s = SECTIONS[page];
    $('#layers').innerHTML = s.frames.map((f) => {
      const open = selection.frame === f;
      const kids = open ? layersOf(f).map((l, i) => `<li><button type="button" class="ui-layer ui-layer--child${selection.el === l.el ? ' is-selected' : ''}" style="--d:${l.depth}" data-layer-frame="${f.i}" data-layer="${i}">
        <svg class="ic"><use href="#${l.kind === 'text' ? 'i-text' : l.kind === 'auto' ? 'i-autolayout' : 'i-rect'}"/></svg>${esc(l.name)}</button></li>`).join('') : '';
      return `<li><button type="button" class="ui-layer${open && !selection.el ? ' is-selected' : ''}${f.i === current ? ' is-current' : ''}" data-layer-frame="${f.i}">
        <svg class="ic ui-layer__caret${open ? ' is-open' : ''}"><use href="#i-right"/></svg><svg class="ic"><use href="#i-frame"/></svg>${esc(f.title)}</button>
        ${kids ? `<ul>${kids}</ul>` : ''}</li>`;
    }).join('');
  }
  $('#layers').addEventListener('click', (e) => {
    const b = e.target.closest('[data-layer-frame]'); if (!b) return;
    const f = FRAMES[Number(b.dataset.layerFrame)];
    if (b.dataset.layer != null) { select(f, layersOf(f)[Number(b.dataset.layer)].el); return; }
    if (selection.frame === f && !selection.el) { goTo(f.i); return; }
    select(f);
    if (f.i !== current) goTo(f.i, { keepSelection: true });
  });
  $('#layers').addEventListener('pointerover', (e) => {
    const b = e.target.closest('[data-layer]');
    if (!b) { hoverBox.hidden = true; return; }
    const l = layersOf(FRAMES[Number(b.dataset.layerFrame)])[Number(b.dataset.layer)];
    showHover(l.el);
  });
  $('#layers').addEventListener('pointerleave', () => { hoverBox.hidden = true; });
  function showHover(el) {
    if (!el) { hoverBox.hidden = true; return; }
    const b = boxFor(el);
    hoverBox.hidden = false;
    Object.assign(hoverBox.style, { transform: `translate(${b.x}px, ${b.y}px)`, width: b.w + 'px', height: b.h + 'px' });
  }

  // Pestañas
  $$('[data-ltab]').forEach((t) => t.addEventListener('click', () => {
    $$('[data-ltab]').forEach((x) => { x.classList.toggle('is-active', x === t); x.setAttribute('aria-selected', String(x === t)); });
    $$('[data-lpane]').forEach((p) => { p.hidden = p.dataset.lpane !== t.dataset.ltab; });
  }));
  let rtab = 'design';
  $$('[data-rtab]').forEach((t) => t.addEventListener('click', () => {
    rtab = t.dataset.rtab;
    $$('[data-rtab]').forEach((x) => { x.classList.toggle('is-active', x === t); x.setAttribute('aria-selected', String(x === t)); });
    renderProps();
  }));

  // Recursos: componentes del proyecto
  const ASSETS = [
    { name: 'Botón', desc: 'Componente principal y 3 instancias', frame: 'demo-componentes', ic: 'i-component' },
    { name: 'Tarjeta · Auto Layout', desc: 'Contenedor que se adapta solo', frame: 'demo-auto-layout', ic: 'i-autolayout' },
    { name: 'Pantallas DAM Planner', desc: 'Login, panel y detalle', frame: 'prototipo', ic: 'i-phone' },
    { name: 'Editor educativo', desc: 'Formas, texto, capas, deshacer', frame: 'interfaz-figma', ic: 'i-frame' },
    { name: 'Pila de capas', desc: 'Vista explosionada 3D', frame: 'capas-3d', ic: 'i-layers' },
    { name: 'Logotipo 3D', desc: '5 piezas independientes', frame: 'portada', ic: 'i-sparkle' }
  ];
  $('#assets').innerHTML = ASSETS.map((a, i) => `<li><button type="button" data-asset="${i}"><span class="ui-asset__thumb"><svg class="ic"><use href="#${a.ic}"/></svg></span><span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></span></button></li>`).join('');
  $('#assets').addEventListener('click', (e) => { const b = e.target.closest('[data-asset]'); if (b) goTo(frameById(ASSETS[Number(b.dataset.asset)].frame).i); });

  /* Panel derecho contextual */
  const rgbToHex = (c) => { const m = c.match(/\d+(\.\d+)?/g); if (!m || (m[3] !== undefined && Number(m[3]) === 0)) return 'transparente'; return '#' + m.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const row = (k, v) => `<div class="pp-row"><span>${k}</span><b>${v}</b></div>`;
  function section(title, body) { return `<section class="pp-sec"><p class="pp-sec__title">${title}</p>${body}</section>`; }
  function swatch(c) { return `<span class="pp-swatch" style="--c:${c}"></span>${c}`; }
  const CANVAS_BG = ['#1E1E1E', '#2C2C2C', '#F5F5F5', '#E5E5E5'];

  function renderProps() {
    const box = $('#props');
    const f = selection.frame, el = selection.el;
    if (rtab === 'proto') { box.innerHTML = protoProps(f); return; }
    if (rtab === 'dev') { box.innerHTML = devProps(f, el); return; }
    if (!f) {
      const ch = CHAPTERS[page];
      box.innerHTML =
        section('Página', row('Nombre', ch.n === 0 ? 'Portada' : esc(ch.title)) + row('Frames', SECTIONS[page].frames.length) + row('Duración', ch.time + ' min')) +
        section('Fondo del lienzo', `<div class="pp-swatches">${CANVAS_BG.map((c) => `<button type="button" data-canvas-bg="${c}" class="${(state.canvasBg || '#1E1E1E') === c ? 'is-active' : ''}" style="--c:${c}" aria-label="Fondo ${c}"></button>`).join('')}</div>`) +
        section('Proyecto', row('Archivo', 'FIGMA LAB.fig') + row('Frames', N) + row('Duración total', CHAPTERS.reduce((a, c) => a + c.time, 0) + ' min') + row('Comentarios', state.pins.filter((p) => p.text).length)) +
        `<p class="pp-hint">Selecciona un frame o un elemento para ver sus propiedades. Doble clic en un frame para acercarte.</p>`;
      return;
    }
    const n = NOTES[f.id] || { t: 0, say: [] };
    if (!el) {
      const bg = rgbToHex(getComputedStyle(f.el).backgroundColor);
      box.innerHTML =
        section('Frame', row('Nombre', esc(f.title)) + row('Tipo', 'Diapositiva 16:9')) +
        section('Posición y tamaño', `<div class="pp-grid">${row('X', f.x)}${row('Y', f.y)}${row('W', FW)}${row('H', FH)}</div>`) +
        section('Relleno', row('Fill', swatch(bg))) +
        section('Contenido', row('Capítulo', f.chapter === 0 ? 'Portada' : pad2(f.chapter) + ' · ' + esc(CHAPTERS[f.chapter].title)) + row('Tiempo', String(n.t).replace('.', ',') + ' min') + (n.say[0] ? `<p class="pp-text">${esc(n.say[0])}</p>` : '')) +
        `<div class="pp-actions"><button type="button" class="ui-btn ui-btn--ghost" data-act="fit">Ajustar al frame</button><button type="button" class="ui-btn ui-btn--blue" data-act="present">Presentar desde aquí</button></div>`;
      return;
    }
    const cs = getComputedStyle(el);
    const fr = boxFor(f.el), er = boxFor(el), k = fr.w / FW;
    const hasText = [...el.childNodes].some((nd) => nd.nodeType === 3 && nd.textContent.trim()) || /^H[1-6]$|^P$/.test(el.tagName);
    box.innerHTML =
      section('Capa', row('Nombre', esc(layersOf(f).find((l) => l.el === el)?.name || el.tagName.toLowerCase())) + row('Elemento', `&lt;${el.tagName.toLowerCase()}&gt;`)) +
      section('Posición y tamaño', `<div class="pp-grid">${row('X', Math.round((er.x - fr.x) / k))}${row('Y', Math.round((er.y - fr.y) / k))}${row('W', el.offsetWidth)}${row('H', el.offsetHeight)}</div>`) +
      section('Diseño', row('Display', cs.display) + (cs.display.includes('flex') || cs.display.includes('grid') ? row('Gap', cs.gap) : '') + row('Padding', cs.padding) + row('Radio', cs.borderRadius)) +
      (hasText ? section('Texto', row('Fuente', esc(cs.fontFamily.split(',')[0].replace(/"/g, ''))) + row('Tamaño', cs.fontSize) + row('Peso', cs.fontWeight) + row('Interlineado', cs.lineHeight)) : '') +
      section('Relleno', row('Fill', swatch(rgbToHex(cs.backgroundColor))) + row('Texto', swatch(rgbToHex(cs.color)))) +
      `<p class="pp-hint">Valores leídos en directo del navegador: es lo mismo que haría el modo Inspección.</p>`;
  }
  function protoProps(f) {
    if (!f) {
      return section('Flujo de la presentación', `<ol class="pp-flow">${FRAMES.map((x) => `<li class="${x.i === current ? 'is-current' : ''}"><button type="button" data-goto-frame="${x.i}">${esc(x.title)}</button></li>`).join('')}</ol>`) +
        `<p class="pp-hint">Punto de inicio: Portada. Cada frame lleva al siguiente.</p>`;
    }
    const nx = FRAMES[f.i + 1], pv = FRAMES[f.i - 1];
    const link = (label, a, b, c) => `<div class="pp-int"><p class="pp-int__trigger">${label}</p><div class="pp-int__row"><span>Acción</span><b>${a}</b></div><div class="pp-int__row"><span>Destino</span><b>${b}</b></div><div class="pp-int__row"><span>Animación</span><b>${c}</b></div></div>`;
    return section('Interacciones', (nx ? link('Al pulsar → o «Siguiente»', 'Navegar a', esc(nx.title), 'Smart animate · cámara') : '<p class="pp-text">Último frame del flujo.</p>') +
        (pv ? link('Al pulsar ←', 'Volver', esc(pv.title), 'Smart animate · cámara') : '')) +
      `<div class="pp-actions"><button type="button" class="ui-btn ui-btn--blue" data-act="present"><svg class="ic"><use href="#i-play"/></svg>Presentar desde aquí</button></div>`;
  }
  function devProps(f, el) {
    const target = el || (f && f.el);
    if (!target) return `<p class="pp-hint">Selecciona un frame o un elemento para ver su código de referencia, como en el modo Inspección (Dev Mode).</p>`;
    const cs = getComputedStyle(target);
    const lines = [['width', target.offsetWidth + 'px'], ['height', target.offsetHeight + 'px']];
    if (cs.display !== 'block') lines.push(['display', cs.display]);
    if (cs.display.includes('flex')) { lines.push(['flex-direction', cs.flexDirection]); if (cs.gap !== 'normal') lines.push(['gap', cs.gap]); lines.push(['align-items', cs.alignItems]); }
    if (cs.padding !== '0px') lines.push(['padding', cs.padding]);
    const bg = rgbToHex(cs.backgroundColor); if (bg !== 'transparente') lines.push(['background', bg]);
    if (cs.borderRadius !== '0px') lines.push(['border-radius', cs.borderRadius]);
    lines.push(['color', rgbToHex(cs.color)], ['font', `${cs.fontWeight} ${cs.fontSize}/${cs.lineHeight} ${cs.fontFamily.split(',')[0]}`]);
    const name = (el ? (layersOf(f).find((l) => l.el === el)?.name || 'capa') : f.title).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return section('CSS', `<pre class="pp-code"><span class="tk-k">.${esc(name)}</span> {\n${lines.map(([p, v]) => `  <span class="tk-p">${p}</span>: <span class="tk-v">${esc(v)}</span>;`).join('\n')}\n}</pre>`) +
      `<div class="pp-actions"><button type="button" class="ui-btn ui-btn--ghost" data-act="copy-css">Copiar CSS</button></div>` +
      `<p class="pp-hint">Código de referencia generado a partir de los estilos reales. No convierte el diseño en una app: es una ayuda para quien programa.</p>`;
  }
  $('#props').addEventListener('click', (e) => {
    const bgb = e.target.closest('[data-canvas-bg]');
    if (bgb) { state.canvasBg = bgb.dataset.canvasBg; save(); applyCanvasBg(); renderProps(); return; }
    const g = e.target.closest('[data-goto-frame]'); if (g) { goTo(Number(g.dataset.gotoFrame)); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'fit') focusFrame(selection.frame);
    if (a.dataset.act === 'present') { if (selection.frame) current = selection.frame.i; setMode('present'); }
    if (a.dataset.act === 'copy-css') {
      const txt = $('#props .pp-code').textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('CSS copiado al portapapeles.')).catch(() => toast('No se pudo copiar: selecciona el texto manualmente.'));
    }
  });
  function applyCanvasBg() {
    const c = state.canvasBg || '#1E1E1E';
    canvas.style.setProperty('--canvas-bg', c);
    canvas.classList.toggle('is-light', c === '#F5F5F5' || c === '#E5E5E5');
  }

  /* 7. NAVEGACIÓN ======================================================== */
  let current = clamp(state.frame || 0, 0, N - 1);
  let entered = null;
  function goTo(i, opts = {}) {
    i = clamp(i, 0, N - 1);
    const prev = FRAMES[current];
    current = i;
    const f = FRAMES[i];
    if (!opts.keepSelection) select(state.mode === 'present' ? null : f);
    setPage(f.chapter);
    focusFrame(f, { done: () => enter(f) });
    if (prev && prev !== f && entered === prev && FL.hooks.leave[prev.id]) FL.hooks.leave[prev.id]();
    state.frame = i; save();
    if (i > 0 && !state.timer.startedAt && state.timer.elapsed === 0) startTimer();
    try { history.replaceState(null, '', '#' + f.id); } catch (e) { /* file:// */ }
    updateHud();
    renderLayers();
    renderPopup();
    $('#hintStart').hidden = true;
    if (state.mode !== 'present') { placePeopleNear(); }
  }
  function enter(f) {
    entered = f;
    if (FL.hooks.enter[f.id]) FL.hooks.enter[f.id]();
    if (f.id === 'interfaz-figma' && FL.Sim) FL.Sim.fit();
    revealFrame(f);
  }
  function placePeopleNear() { if (!gsap || isReduced()) { placePeople(); scheduleOverlay(); } }
  const next = () => goTo(current + 1);
  const prev = () => goTo(current - 1);

  // Animación de aparición de los bloques del frame al llegar
  const revealed = new Set();
  function revealFrame(f) {
    if (!gsap || isReduced() || revealed.has(f.id)) return;
    revealed.add(f.id);
    const items = $$('.slide__head > *, .slide__inner > *:not(.slide__head), .cover-s__main > *, .cover-s__stats', f.el);
    gsap.from(items, { y: 24, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'expo.out', clearProps: 'transform,opacity' });
  }

  // Botones de navegación dentro de los frames
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); goTo(Number(g.dataset.goto)); return; }
    if (e.target.closest('[data-overview]')) overview();
  });

  // Pausa animaciones CSS de los frames que no se ven
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => en.target.classList.toggle('is-offscreen', !en.isIntersecting)), { root: canvas });
    FRAMES.forEach((f) => io.observe(f.el));
  }

  /* 8. ENTRADA =========================================================== */
  let tool = 'move';
  let spaceDown = false;
  let gesture = null;
  const INTERACTIVE = 'button, a, input, select, textarea, label, [contenteditable], [data-interactive], .sim, .phone, .proto-screens, .switch, .seg, .reveal, .q-opt, .comment-form, .ws-step, .version, .cl-item__btns, .c2__canvas';
  function setTool(t) {
    tool = t;
    $$('.ui-tool').forEach((b) => { const on = b.dataset.tool === t; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    canvas.dataset.tool = t;
  }
  $('#uiTools').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]'); if (!b) return;
    const t = b.dataset.tool;
    if (t === 'frame') { focusFrame(selection.frame || FRAMES[current]); return; }
    if (t === 'rect' || t === 'ellipse' || t === 'text') {
      // Las herramientas de dibujo abren el editor educativo con esa herramienta activa
      const f = frameById('interfaz-figma'); goTo(f.i);
      setTimeout(() => FL.Sim && FL.Sim.setTool(t), 400);
      toast('Editor educativo: haz clic dentro del frame del móvil para crear la forma.');
      return;
    }
    setTool(t);
    if (t === 'comment') toast('Haz clic en cualquier punto del lienzo para dejar un comentario.');
  });

  let suppressLabelClick = false;
  canvas.addEventListener('pointerdown', (e) => {
    const panning = spaceDown || tool === 'hand' || e.button === 1;
    // Las etiquetas y comentarios del lienzo son botones, salvo cuando se usa la mano
    if (!panning && e.target.closest('#overlay button, #overlay form, #overlay input')) return;
    const onInteractive = !panning && e.target.closest(INTERACTIVE) && e.target.closest('.frame');
    if (onInteractive) return; // los controles de las actividades funcionan con normalidad
    if (e.button === 2) return;
    if (camTween) { camTween.kill(); camTween = null; }
    gesture = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, pan: panning, id: e.pointerId };
    if (panning) { canvas.classList.add('is-panning'); canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!gesture) {
      // Resalta al pasar el ratón la capa que se seleccionaría (modo Editor)
      if (state.mode === 'editor' && tool === 'move' && !spaceDown) {
        const f = frameOf(e.target);
        if (f && !e.target.closest(INTERACTIVE)) { const l = layerAt(f, e.clientX, e.clientY); showHover(l ? l.el : f.el); } else hoverBox.hidden = true;
      }
      return;
    }
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) > 4) {
      gesture.moved = true;
      if (!gesture.pan) { gesture.pan = true; canvas.classList.add('is-panning'); try { canvas.setPointerCapture(gesture.id); } catch (err) { /* nada */ } }
      hoverBox.hidden = true;
    }
    if (gesture.pan && gesture.moved) { cam.x = gesture.cx + dx; cam.y = gesture.cy + dy; applyCam(); }
  });
  const endGesture = (e) => {
    if (!gesture) return;
    const g = gesture; gesture = null;
    canvas.classList.remove('is-panning');
    if (g.moved || g.pan) { suppressLabelClick = true; setTimeout(() => { suppressLabelClick = false; }, 0); return; }
    // Clic sin arrastrar
    const c = canvasRect();
    const wx = (e.clientX - c.left - cam.x) / cam.z, wy = (e.clientY - c.top - cam.y) / cam.z;
    if (tool === 'comment') { addPin(wx, wy); return; }
    if (state.mode === 'present') return;
    const f = frameOf(e.target);
    if (!f) { select(null); return; }
    const l = layerAt(f, e.clientX, e.clientY);
    if (selection.frame === f && l) select(f, l.el); else select(f);
    if (f.i !== current) { current = f.i; state.frame = f.i; save(); updateHud(); enter(f); renderLayers(); }
  };
  canvas.addEventListener('pointerup', endGesture);
  canvas.addEventListener('pointercancel', () => { gesture = null; canvas.classList.remove('is-panning'); });
  canvas.addEventListener('dblclick', (e) => {
    if (e.target.closest(INTERACTIVE)) return;
    const f = frameOf(e.target);
    if (f) goTo(f.i);
  });

  // Rueda: ratón = zoom en el cursor; panel táctil = desplazar; Ctrl/pellizco = zoom
  function scrollableAncestor(el, dy) {
    for (let n = el; n && n !== canvas; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 2) {
        const oy = getComputedStyle(n).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && ((dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) || (dy < 0 && n.scrollTop > 0))) return n;
      }
    }
    return null;
  }
  canvas.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && scrollableAncestor(e.target, e.deltaY)) return;
    e.preventDefault();
    if (camTween) { camTween.kill(); camTween = null; }
    const c = canvasRect();
    const sx = e.clientX - c.left, sy = e.clientY - c.top;
    const looksLikeMouse = e.deltaMode === 1 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
    const mode = state.wheel || 'auto';
    const zoom = e.ctrlKey || e.metaKey || mode === 'zoom' || (mode === 'auto' && looksLikeMouse && !e.shiftKey);
    if (zoom) {
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomAt(sx, sy, Math.exp(-clamp(d, -120, 120) * (e.ctrlKey && !looksLikeMouse ? 0.01 : 0.0022)));
    } else {
      cam.x -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; cam.y -= e.shiftKey && !e.deltaX ? 0 : e.deltaY; applyCam();
    }
  }, { passive: false });

  // Teclado
  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  function onKey(e) {
    const t = e.target;
    if (e.key === 'Escape') {
      if (!$('#shortcuts').hidden) { $('#shortcuts').hidden = true; return; }
      if (!$('#menu').hidden) { toggleMenu(false); return; }
      if (introActive) { skipIntro(); return; }
      if (typing(t)) { t.blur(); return; }
      if (state.mode === 'present') { setMode('editor'); return; }
      select(null);
      return;
    }
    if (introActive) { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); skipIntro(); } return; }
    if (typing(t)) return;
    // Espacio = mano temporal, salvo en los controles de las actividades (donde activa el botón)
    if (e.key === ' ' && !(t.closest('.frame') && t.closest('button, [role="radio"], [role="tab"]'))) {
      if (!spaceDown) { spaceDown = true; canvas.classList.add('is-space'); }
      e.preventDefault(); return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === '+' || e.key === '=')) { e.preventDefault(); centerZoom(1.25); return; }
    if (mod && e.key === '-') { e.preventDefault(); centerZoom(0.8); return; }
    if (mod && e.key === '0') { e.preventDefault(); $('#zoomPct').click(); return; }
    if (mod || e.altKey) return;
    if (e.shiftKey && (e.key === '!' || e.code === 'Digit1')) { e.preventDefault(); overview(); return; }
    if (e.shiftKey && (e.key === '"' || e.code === 'Digit2')) { e.preventDefault(); focusFrame(selection.frame || FRAMES[current]); return; }
    if (t.closest && t.closest('#sim') && /^[vrot]$/i.test(e.key)) return; // atajos propios del editor educativo
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); goTo(0); break;
      case 'End': e.preventDefault(); goTo(N - 1); break;
      case 'm': case 'M': setMode(state.mode === 'present' ? 'editor' : 'present'); break;
      case 'o': case 'O': overview(); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'n': case 'N': openPopup(); break;
      case 'v': case 'V': setTool('move'); break;
      case 'h': case 'H': setTool('hand'); break;
      case 'c': case 'C': setTool('comment'); toast('Haz clic en el lienzo para dejar un comentario.'); break;
      case '?': $('#shortcuts').hidden = false; break;
      default: break;
    }
  }
  document.addEventListener('keydown', onKey);
  document.addEventListener('keyup', (e) => { if (e.key === ' ') { if (spaceDown) e.preventDefault(); spaceDown = false; canvas.classList.remove('is-space'); } });
  window.addEventListener('blur', () => { spaceDown = false; canvas.classList.remove('is-space'); });

  /* 9. MODOS, PANTALLA COMPLETA Y MENÚ =================================== */
  function setMode(m) {
    state.mode = m; save();
    document.body.classList.toggle('mode-present', m === 'present');
    $$('[data-mode]').forEach((b) => { const on = b.dataset.mode === m; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); });
    if (m === 'present') { select(null); gsap && gsap.killTweensOf(Object.values(PEOPLE)); clearTimeout(wanderTimer); }
    else { select(FRAMES[current]); wander(); }
    // Espera a que los paneles terminen de moverse para encuadrar
    setTimeout(() => focusFrame(FRAMES[current], { done: () => enter(FRAMES[current]) }), m === 'present' ? 360 : 380);
    updateHud();
    scheduleOverlay();
  }
  $$('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('#presentBtn').addEventListener('click', () => setMode('present'));
  $('#hudExit').addEventListener('click', () => setMode('editor'));
  $('#hudPrev').addEventListener('click', prev);
  $('#hudNext').addEventListener('click', next);
  $('#hudOverview').addEventListener('click', () => overview());
  $('#hudFs').addEventListener('click', () => toggleFullscreen());
  function updateHud() {
    const f = FRAMES[current];
    $('#hudCount').textContent = pad2(current + 1) + ' / ' + pad2(N);
    $('#hudTitle').textContent = f.title;
    $('#hudTime').textContent = CHAPTERS[f.chapter].time + ' min';
    $('#hudBar').style.width = (current / (N - 1)) * 100 + '%';
    document.title = (current ? f.title + ' — ' : '') + 'FIGMA LAB — Del diseño a la realidad.fig';
  }
  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    try {
      if (!d.fullscreenElement && !d.webkitFullscreenElement) { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => toast('Pantalla completa no disponible. Prueba con F11.')); }
      else (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } catch (err) { toast('Pantalla completa no disponible.'); }
  }
  document.addEventListener('fullscreenchange', () => setTimeout(() => focusFrame(FRAMES[current], { duration: 0.3 }), 120));
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (state.mode === 'present') focusFrame(FRAMES[current], { duration: 0 }); else scheduleOverlay(); checkSmall(); }, 150); });
  let resizeTimer;

  function toggleMenu(open) {
    const m = $('#menu');
    m.hidden = open === undefined ? !m.hidden : !open;
    $('#menuBtn').setAttribute('aria-expanded', String(!m.hidden));
  }
  $('#menuBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
  document.addEventListener('click', (e) => { if (!$('#menu').hidden && !e.target.closest('#menu')) toggleMenu(false); });
  $('#menu').addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]'); if (!a) return;
    const act = a.dataset.action;
    toggleMenu(false);
    if (act === 'intro') playIntro(true);
    if (act === 'overview') overview();
    if (act === 'perf') { state.perf = !state.perf; save(); applyPrefs(); toast(state.perf ? 'Modo rendimiento activado: sin 3D WebGL ni animaciones ambientales.' : 'Modo rendimiento desactivado.'); if (state.perf) { clearTimeout(wanderTimer); } else wander(); }
    if (act === 'wheel') { const order = ['auto', 'zoom', 'pan']; state.wheel = order[(order.indexOf(state.wheel || 'auto') + 1) % 3]; save(); applyPrefs(); }
    if (act === 'shortcuts') $('#shortcuts').hidden = false;
    if (act === 'reset') {
      if (!window.confirm('¿Reiniciar el progreso?\n\nSe borrarán las actividades, el cuestionario, los comentarios del lienzo y el cronómetro.')) return;
      FL.setResetting(); storage.clear();
      window.location.href = window.location.pathname;
    }
  });
  $('#shortcuts').addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === $('#shortcuts')) $('#shortcuts').hidden = true; });
  $('#shareBtn').addEventListener('click', () => {
    const url = window.location.href;
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Enlace a este frame copiado.')).catch(() => toast(url));
  });

  // Nombre editable de la portada
  const nameEl = $('#presenterName');
  if (nameEl) {
    if (state.presenterName) nameEl.textContent = state.presenterName;
    nameEl.addEventListener('input', () => { state.presenterName = nameEl.textContent.trim(); save(); });
    nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameEl.blur(); } });
  }

  // Pantallas pequeñas
  function checkSmall() { $('#smallScreen').classList.toggle('is-on', window.innerWidth < 900 && !state.smallOk); }
  $('#smallContinue').addEventListener('click', () => { state.smallOk = true; save(); checkSmall(); });

  /* 10. NOTAS DEL EXPOSITOR Y CRONÓMETRO ================================== */
  const elapsed = () => state.timer.elapsed + (state.timer.startedAt ? Date.now() - state.timer.startedAt : 0);
  const fmt = (ms) => { const s = Math.floor(ms / 1000); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
  function startTimer() { if (!state.timer.startedAt) { state.timer.startedAt = Date.now(); save(); } }
  function toggleTimer() {
    if (state.timer.startedAt) { state.timer.elapsed += Date.now() - state.timer.startedAt; state.timer.startedAt = null; } else state.timer.startedAt = Date.now();
    save(); tickTimer();
  }
  let popup = null;
  const popupAlive = () => popup && !popup.closed;
  function notesHTML(f) {
    const n = NOTES[f.id] || { t: 0, say: [], ask: '', demo: '' };
    const ch = CHAPTERS[f.chapter];
    const list = (a) => '<ul>' + a.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
    return `<p class="pn-now">${esc(f.title)}</p>
      <div class="pn-meta"><span>${ch.n === 0 ? 'Portada' : 'Capítulo ' + ch.n + ' · ' + esc(ch.title)}</span><span class="t">Este frame: ${String(n.t).replace('.', ',')} min</span><span>Capítulo: ${ch.time} min</span></div>
      <div class="pn-block"><p>Qué decir</p>${list(n.say)}</div>
      ${n.ask ? `<div class="pn-block pn-block--ask"><p>Pregunta a la clase</p>${esc(n.ask)}</div>` : ''}
      ${n.demo ? `<div class="pn-block pn-block--demo"><p>Demostración</p>${esc(n.demo)}</div>` : ''}`;
  }
  const POPUP_CSS = `*{box-sizing:border-box}body{margin:0;background:#1E1E1E;color:#EDEDED;font:15px/1.5 Inter,"Segoe UI",system-ui,sans-serif;height:100vh;display:grid;grid-template-rows:auto 1fr auto}
    header,footer{display:flex;align-items:center;gap:12px;padding:12px 16px;background:#2C2C2C;border-bottom:1px solid #383838}footer{border:0;border-top:1px solid #383838}
    #pn-count{font:12px Consolas,monospace;color:#B3B3B3}#pn-title{font-weight:700}#pn-timer{margin-left:auto;font:700 32px Consolas,monospace}#pn-timer.run{color:#0ACF83}
    main{display:grid;grid-template-columns:1.4fr 1fr;gap:16px;padding:16px;min-height:0}#pn-notes{overflow:auto;font-size:18px}
    .pn-now{font:700 24px Inter,"Segoe UI",system-ui,sans-serif;text-transform:none;letter-spacing:-.01em;margin:0 0 8px}.pn-meta{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.pn-meta span{font-size:12px;padding:2px 9px;border-radius:99px;background:#383838;color:#B3B3B3}.pn-meta .t{color:#0ACF83}
    .pn-block{padding:12px 14px;border-radius:10px;background:#2C2C2C;margin-bottom:10px}.pn-block>p:first-child{margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A8A8A}.pn-block ul{margin:0;padding-left:20px}.pn-block--ask{box-shadow:inset 3px 0 #0D99FF}.pn-block--demo{box-shadow:inset 3px 0 #F24E1E}
    aside{display:flex;flex-direction:column;gap:10px;min-height:0}.next-label{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A8A8A;margin:0}
    #pn-next-title{font-weight:700;margin:0}#pn-preview{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:8px;outline:1px solid #444;background:#fff}#pn-preview .frame{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
    button{font:inherit;font-weight:600;color:#fff;background:#383838;border:0;border-radius:8px;padding:10px 16px;cursor:pointer}button:hover{background:#444}.primary{background:#0D99FF}#pn-status{color:#FF7262;font-size:13px;margin-left:auto}`;

  function openPopup() {
    const w = window.open('', 'figmalab-studio-notas', 'width=1100,height=720');
    if (!w) { toast('El navegador bloqueó la ventana. Permite las ventanas emergentes para este sitio.'); return; }
    popup = w;
    try {
      const d = popup.document;
      d.open();
      d.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><base href="${esc(location.href.split('#')[0])}"><title>Notas · FIGMA LAB</title>
        <link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/studio.css"><style>${POPUP_CSS}</style></head>
        <body class="popup"><header><span id="pn-count"></span><span id="pn-title"></span><span id="pn-timer">00:00</span></header>
        <main><section id="pn-notes"></section><aside><p class="next-label">Siguiente</p><p id="pn-next-title"></p><div id="pn-preview"></div></aside></main>
        <footer><button id="pn-prev">← Anterior</button><button id="pn-next" class="primary">Siguiente →</button><button id="pn-timer-btn">Pausar</button><button id="pn-timer-reset">Reiniciar tiempo</button><span id="pn-status"></span></footer></body></html>`);
      d.close();
      d.getElementById('pn-prev').addEventListener('click', prev);
      d.getElementById('pn-next').addEventListener('click', next);
      d.getElementById('pn-timer-btn').addEventListener('click', toggleTimer);
      d.getElementById('pn-timer-reset').addEventListener('click', () => { state.timer = { elapsed: 0, startedAt: null }; save(); tickTimer(); });
      d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'PageDown') next(); if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev(); });
      renderPopup(); tickTimer(); popup.focus();
      toast('Notas abiertas: arrastra esa ventana a tu pantalla.');
    } catch (err) { toast('No se pudo preparar la ventana de notas.'); }
  }
  function renderPopup() {
    if (!popupAlive()) return;
    try {
      const d = popup.document, f = FRAMES[current], nx = FRAMES[current + 1];
      d.getElementById('pn-count').textContent = pad2(current + 1) + ' / ' + pad2(N);
      d.getElementById('pn-title').textContent = f.title;
      d.getElementById('pn-notes').innerHTML = notesHTML(f);
      d.getElementById('pn-next-title').textContent = nx ? nx.title : 'Fin de la presentación';
      const pv = d.getElementById('pn-preview');
      pv.innerHTML = '';
      if (nx) {
        const c = nx.el.cloneNode(true);
        c.removeAttribute('id'); $$('[id]', c).forEach((x) => x.removeAttribute('id'));
        $$('canvas', c).forEach((x) => x.remove());
        Object.assign(c.style, { left: '0px', top: '0px' });
        pv.appendChild(d.importNode(c, true));
        const scaleIt = () => { const k = pv.clientWidth / FW; pv.firstChild.style.transform = `scale(${k})`; };
        scaleIt(); popup.onresize = scaleIt;
      }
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
  window.addEventListener('pagehide', () => { if (popupAlive()) { try { popup.document.getElementById('pn-status').textContent = 'Página principal recargada: pulsa «Notas» para reconectar.'; } catch (e) { /* nada */ } } });

  /* 11. INTRO CINEMATOGRÁFICA ============================================ */
  let introActive = false;
  let introTl = null;
  let introThree = null;
  const LOGO = [
    { d: 'M19 0H9.5a9.5 9.5 0 0 0 0 19H19z', c: '#F24E1E', from: [-128, -72], box: [0, 0, 19, 19] },
    { d: 'M19 0h9.5a9.5 9.5 0 0 1 0 19H19z', c: '#FF7262', from: [104, -84], box: [19, 0, 19, 19] },
    { d: 'M19 19H9.5a9.5 9.5 0 0 0 0 19H19z', c: '#A259FF', from: [-150, 44], box: [0, 19, 19, 19] },
    { d: 'M38 28.5a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0z', c: '#1ABCFE', from: [128, 58], box: [19, 19, 19, 19] },
    { d: 'M19 38H9.5a9.5 9.5 0 1 0 9.5 9.5z', c: '#0ACF83', from: [-12, 102], box: [0, 38, 19, 19] }
  ];
  function buildIntroSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const draw = $('#introDraw'), logo = $('#introLogo');
    draw.innerHTML = ''; logo.innerHTML = '';
    LOGO.forEach((p, i) => {
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'ip');
      g.dataset.i = i;
      g.innerHTML = `<rect class="ip__box" x="${p.box[0] - 19}" y="${p.box[1] - 28.5}" width="${p.box[2]}" height="${p.box[3]}"/><path class="ip__shape" d="${p.d}" transform="translate(-19 -28.5)" fill="${p.c}" stroke="${p.c}"/>`;
      logo.appendChild(g);
    });
  }
  function svgPoint(x, y) {
    // Convierte coordenadas del viewBox (-200..200, -150..150) a píxeles de pantalla
    const svg = $('#introSvg'), r = svg.getBoundingClientRect();
    const s = Math.min(r.width / 400, r.height / 300);
    return { x: r.left + r.width / 2 + x * s, y: r.top + r.height / 2 + y * s, s };
  }
  function uiShow(visible, animate) {
    const parts = ['#uiTop', '#uiLeft', '#uiRight', '#uiTools', '#uiZoom'];
    if (!gsap || !animate) { parts.forEach((p) => gsap && gsap.set(p, { clearProps: 'transform,opacity' })); document.body.classList.toggle('ui-hidden', !visible); return null; }
    document.body.classList.remove('ui-hidden');
    const tl = gsap.timeline();
    tl.from('#uiTop', { y: -56, opacity: 0, duration: 0.6, ease: 'expo.out' })
      .from('#uiLeft', { x: -260, opacity: 0, duration: 0.7, ease: 'expo.out' }, '-=0.35')
      .from('#uiRight', { x: 260, opacity: 0, duration: 0.7, ease: 'expo.out' }, '<')
      .from(['#uiTools', '#uiZoom'], { y: 70, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.08 }, '-=0.45');
    return tl;
  }
  async function playIntro(manual) {
    const intro = $('#intro');
    if (!gsap || isReduced()) { finishIntro(true); return; }
    introActive = true;
    intro.classList.add('is-on');
    intro.removeAttribute('aria-hidden');
    document.body.classList.add('ui-hidden', 'is-intro');
    buildIntroSvg();
    const cursor = $('#introCursor');
    const caption = $('#introCaption');
    const say = (t) => () => { caption.textContent = t; gsap.fromTo(caption, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4 }); };
    const pieces = $$('#introLogo .ip');
    const cur = { x: 0, y: 0 };
    const moveCursor = () => { const p = svgPoint(cur.x, cur.y); cursor.style.transform = `translate(${p.x}px, ${p.y}px)`; };
    cur.x = 230; cur.y = 160; moveCursor();
    gsap.set('#introGuides, #introSel', { opacity: 0 });
    gsap.set(intro, { opacity: 1 });
    pieces.forEach((g, i) => {
      const [fx, fy] = LOGO[i].from;
      gsap.set(g, { x: fx, y: fy, scale: 1.5, transformOrigin: '50% 50%' });
      gsap.set($('.ip__box', g), { opacity: 0, scaleX: 0, scaleY: 0, transformOrigin: '0% 0%' });
      const sh = $('.ip__shape', g); const len = sh.getTotalLength();
      gsap.set(sh, { strokeDasharray: len, strokeDashoffset: len, fillOpacity: 0 });
    });
    // Precarga del 3D en paralelo (si procede)
    const want3d = !html.classList.contains('is-perf') && FL.Logo3D.webglOK();
    const threeReady = want3d ? FL.Logo3D.loadThree().catch(() => null) : Promise.resolve(null);

    const tl = introTl = gsap.timeline({ onComplete: () => finishIntro(false) });
    tl.call(say('Nuevo archivo · FIGMA LAB.fig'))
      .fromTo('.intro__grid', { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1, ease: 'power2.out' })
      .fromTo(cursor, { opacity: 0 }, { opacity: 1, duration: 0.3 }, '-=0.4')
      .call(say('Dibujando formas…'));
    pieces.forEach((g, i) => {
      const [fx, fy] = LOGO[i].from;
      const b = LOGO[i].box;
      const sx = fx + (b[0] - 19) * 1.5, sy = fy + (b[1] - 28.5) * 1.5;
      tl.to(cur, { x: sx, y: sy, duration: i ? 0.4 : 0.7, ease: 'power2.inOut', onUpdate: moveCursor })
        .to($('.ip__box', g), { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.32, ease: 'power1.out' })
        .to(cur, { x: sx + b[2] * 1.5, y: sy + b[3] * 1.5, duration: 0.32, ease: 'power1.out', onUpdate: moveCursor }, '<')
        .to($('.ip__shape', g), { strokeDashoffset: 0, duration: 0.35, ease: 'power2.inOut' })
        .to($('.ip__shape', g), { fillOpacity: 1, duration: 0.25 }, '-=0.1')
        .to($('.ip__box', g), { opacity: 0, duration: 0.2 }, '<');
    });
    tl.call(say('Componiendo el símbolo'))
      .to(cur, { x: 120, y: 120, duration: 0.6, ease: 'power2.inOut', onUpdate: moveCursor })
      .to(pieces, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.9, ease: 'expo.inOut', stagger: 0.05 }, '<')
      .to('#introGuides', { opacity: 1, duration: 0.4 })
      .fromTo('#introSel', { opacity: 0, scale: 1.08, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, '<0.1')
      .call(say('Abriendo el editor'))
      .add(() => { uiShow(true, true); }, '+=0.25')
      .to({}, { duration: 1.3 });
    // Profundidad 3D
    tl.add(() => {
      threeReady.then(async (THREE) => {
        if (!THREE || !introActive) return;
        try {
          const vh = window.innerHeight, s = svgPoint(0, 0).s;
          const dist = (vh / s) / (2 * Math.tan((28 / 2) * Math.PI / 180));
          introThree = await FL.Logo3D.create($('#introThree'), { interactive: false, autoRotate: false, distance: dist });
          if (!introActive) { introThree.dispose(); introThree = null; return; }
          introThree.reset(); introThree.resume();
          gsap.to('#introLogo, #introSel, #introGuides', { opacity: 0, duration: 0.5 });
          gsap.fromTo('#introThree', { opacity: 0 }, { opacity: 1, duration: 0.5 });
          introThree.spin(1); introThree.setExplode(0.55);
          setTimeout(() => introThree && introThree.setExplode(0), 900);
        } catch (err) { /* sin 3D: se mantiene el SVG */ }
      });
    });
    tl.call(say('Del diseño a la realidad'))
      .to(cursor, { opacity: 0, duration: 0.3 })
      .to({}, { duration: want3d ? 2.2 : 0.8 })
      // La cámara se aleja y revela el proyecto
      .add(() => {
        const cover = FRAMES[0];
        const v = view();
        const zIn = Math.min(v.w / 300, v.h / 300) * 0.5;
        Object.assign(cam, { z: zIn, x: v.w / 2 - (cover.x + FW * 0.72) * zIn, y: v.h / 2 - (cover.y + FH * 0.5) * zIn });
        applyCam();
        intro.classList.add('is-leaving');
        gsap.to('.intro__svg, #introThree, .intro__grid, #introCaption', { scale: 0.2, opacity: 0, duration: 1.1, ease: 'expo.inOut' });
        gsap.to(intro, { backgroundColor: 'rgba(30,30,30,0)', duration: 1.1, ease: 'power2.inOut' });
        flyTo(fitTarget(BOUNDS, 80), { duration: 2, bump: 0, ease: 'expo.inOut' });
      })
      .to({}, { duration: 1.6 });
  }
  function skipIntro() { finishIntro(false, true); }
  function finishIntro(instant, skipped) {
    if (introTl) { introTl.kill(); introTl = null; }
    introActive = false;
    if (introThree) { introThree.dispose(); introThree = null; }
    const intro = $('#intro');
    intro.classList.remove('is-on', 'is-leaving');
    intro.setAttribute('aria-hidden', 'true');
    if (gsap) gsap.set(intro, { clearProps: 'all' });
    document.body.classList.remove('is-intro');
    uiShow(true, false);
    document.body.classList.remove('ui-hidden');
    state.introSeen = true; save();
    if (instant || skipped) {
      if (state.mode === 'present') focusFrame(FRAMES[current], { duration: 0 });
      else if (skipped) flyTo(fitTarget(BOUNDS, 80), { duration: 0.8 });
      else Object.assign(cam, fitTarget(BOUNDS, 80)), applyCam();
    }
    if (state.mode !== 'present') { $('#hintStart').hidden = false; select(null); }
    placePeople(); wander();
  }
  $('#introSkip').addEventListener('click', skipIntro);

  /* 12. ARRANQUE ========================================================= */
  applyPrefs();
  applyCanvasBg();
  setMinimap(!!state.minimap);
  renderPins();
  renderPages();
  setTool('move');
  checkSmall();
  if (state.mode === 'present') document.body.classList.add('mode-present');
  $$('[data-mode]').forEach((b) => { const on = b.dataset.mode === (state.mode || 'editor'); b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); });
  const fromHash = FRAMES.findIndex((f) => '#' + f.id === location.hash);
  if (fromHash >= 0) current = fromHash;
  setPage(FRAMES[current].chapter);
  page = -1; setPage(FRAMES[current].chapter);
  updateHud();
  Object.assign(cam, fitTarget(BOUNDS, 80)); applyCam();
  document.body.classList.remove('is-booting');
  // Intro: al abrir la portada sin enlace directo; con enlace o preferencia de poco movimiento, directo al frame
  if (fromHash >= 0 || isReduced()) { finishIntro(true); goTo(current); }
  else playIntro(false);
  FL.Studio = { goTo, next, prev, overview, setMode, flyTo, cam, FRAMES, select, playIntro, skipIntro };
})();
