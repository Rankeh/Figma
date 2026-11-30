/* ==========================================================================
   FIGMA LAB STUDIO · Experiencias interactivas nuevas
   --------------------------------------------------------------------------
   1. Evolución del diseño (deslizador papel → código)
   2. Laboratorio UI/UX (contraste WCAG real, tamaño, jerarquía, espaciado)
   3. Capas en profundidad (vista explosionada con CSS 3D)
   4. Componentes: líneas animadas entre principal e instancias
   5. Modo Prototype: conexiones, nodos y teléfono 3D
   6. Sesión colaborativa simulada
   7. Fidelidad: transición con perspectiva
   8. Microinteracción magnética en botones destacados
   Cada experiencia registra ganchos enter/leave para que studio.js las
   active solo cuando su frame está en pantalla.
   ========================================================================== */
(function () {
  'use strict';
  const FL = window.FL;
  const { $, $$, clamp, esc, icon, state, save } = FL;
  const gsap = window.gsap;
  const hooks = FL.hooks = { enter: {}, leave: {} };
  const reduced = () => document.documentElement.classList.contains('is-reduced');

  /* Escala real en pantalla de un elemento (incluye el zoom de la cámara) */
  const screenScale = (el) => (el.getBoundingClientRect().width / el.offsetWidth) || 1;
  /* Posición de un elemento relativa a un contenedor, en unidades del frame */
  function relRect(el, container) {
    const k = screenScale(container);
    const a = el.getBoundingClientRect(), b = container.getBoundingClientRect();
    return { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k };
  }

  /* 1. EVOLUCIÓN ========================================================== */
  (function evolution() {
    const range = $('#evoRange');
    if (!range) return;
    const STAGES = FL.TIMELINE;
    const device = $('#evoDevice');
    const layers = $$('[data-evo-layer]');
    const sides = $$('[data-evo-side]');
    const ticks = $('#evoTicks');
    ticks.innerHTML = STAGES.map((st, i) => `<li><button type="button" data-evo="${i}" style="--c:${st.color}"><span>${i + 1}</span>${esc(st.label)}</button></li>`).join('');
    const tri = (v, i) => clamp(1 - Math.abs(v - i), 0, 1);
    let shown = -1;
    let tween = null;

    function apply(v) {
      layers.forEach((l) => {
        const i = Number(l.dataset.evoLayer);
        const o = i === 0 ? clamp(1 - v, 0, 1) : i === 1 ? clamp(v, 0, 1) : tri(v, i);
        l.style.opacity = o;
        l.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      });
      sides.forEach((s) => {
        const i = Number(s.dataset.evoSide);
        const o = i === 4 ? clamp(v - 3, 0, 1) : tri(v, i);
        s.style.opacity = o;
        s.style.transform = `translateX(${(1 - o) * 24}px)`;
        s.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      });
      const paper = clamp(1 - v, 0, 1);
      const code = clamp(v - 3, 0, 1);
      device.style.transform = `translateX(${-code * 150}px) rotate(${-4 * paper}deg) scale(${1 - 0.04 * code})`;
      device.classList.toggle('is-paper', v < 0.5);
      const idx = Math.round(v);
      if (idx !== shown) {
        shown = idx;
        const st = STAGES[idx];
        const d = $('#evoDetail');
        d.style.setProperty('--c', st.color);
        d.innerHTML = `<p class="evo__era">Fase ${idx + 1} de ${STAGES.length} · ${esc(st.era)}</p>
          <h3 class="evo__title">${esc(st.title)}</h3><p class="evo__text">${esc(st.text)}</p>
          <div class="tl-cols"><div class="plus"><b>Lo que aporta</b>${esc(st.plus)}</div><div class="minus"><b>Su límite</b>${esc(st.minus)}</div></div>`;
        if (gsap && !reduced()) gsap.from(d.children, { y: 10, opacity: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out' });
        $$('[data-evo]', ticks).forEach((b) => b.classList.toggle('is-active', Number(b.dataset.evo) === idx));
      }
      range.style.setProperty('--p', (v / 4) * 100 + '%');
    }
    function setValue(v, animate) {
      if (tween) { tween.kill(); tween = null; }
      const from = { v: Number(range.value) };
      if (animate && gsap && !reduced()) {
        tween = gsap.to(from, { v, duration: 0.9, ease: 'power3.inOut', onUpdate: () => { range.value = from.v; apply(from.v); } });
      } else { range.value = v; apply(v); }
    }
    function stopPlay() {
      if (tween) { tween.kill(); tween = null; }
      const b = $('#evoPlay'); b.setAttribute('aria-pressed', 'false');
      b.querySelector('use').setAttribute('href', '#i-play'); b.querySelector('span').textContent = 'Reproducir la evolución';
    }
    range.addEventListener('input', () => { stopPlay(); apply(Number(range.value)); });
    ticks.addEventListener('click', (e) => { const b = e.target.closest('[data-evo]'); if (b) { stopPlay(); setValue(Number(b.dataset.evo), true); } });
    $('#evoPlay').addEventListener('click', () => {
      if (tween) { stopPlay(); return; }
      const b = $('#evoPlay'); b.setAttribute('aria-pressed', 'true');
      b.querySelector('use').setAttribute('href', '#i-pause'); b.querySelector('span').textContent = 'Pausar';
      const o = { v: Number(range.value) >= 3.99 ? 0 : Number(range.value) };
      if (!gsap || reduced()) { setValue(4); stopPlay(); return; }
      tween = gsap.to(o, { v: 4, duration: (4 - o.v) * 2.6, ease: 'none', onUpdate: () => { range.value = o.v; apply(o.v); }, onComplete: stopPlay });
    });
    hooks.leave.evolucion = stopPlay;
    apply(0);
  })();

  /* 2. LABORATORIO UI/UX ================================================== */
  (function uxLab() {
    const phone = $('#uxPhone');
    if (!phone) return;
    const BG = [245, 241, 251]; // fondo del teléfono (#F5F1FB)
    const A = { btn: 32, contrast: 18, hier: 15, space: 6 };
    const GOOD = { btn: 52, contrast: 90, hier: 26, space: 20 };
    const BODY = 13; // tamaño del texto normal en px
    const ux = Object.assign({}, A, state.ux || {});
    const inputs = { btn: $('#uxBtn'), contrast: $('#uxContrast'), hier: $('#uxHier'), space: $('#uxSpace') };

    // Contraste según WCAG: luminancia relativa
    const lum = (rgb) => {
      const c = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
    const grayFor = (c) => Math.round(228 - c * 2.28);

    function render() {
      const g = grayFor(ux.contrast);
      const r = ratio([g, g, g], BG);
      phone.style.setProperty('--ux-fg', `rgb(${g},${g},${g})`);
      phone.style.setProperty('--ux-btn', ux.btn + 'px');
      phone.style.setProperty('--ux-title', ux.hier + 'px');
      phone.style.setProperty('--ux-gap', ux.space + 'px');
      $('#uxBtnOut').textContent = ux.btn + ' px';
      $('#uxContrastOut').textContent = r.toFixed(1).replace('.', ',') + ':1';
      $('#uxHierOut').textContent = ux.hier + ' px';
      $('#uxSpaceOut').textContent = ux.space + ' px';
      Object.keys(inputs).forEach((k) => { if (Number(inputs[k].value) !== ux[k]) inputs[k].value = ux[k]; });
      const checks = [
        { ok: r >= 4.5, t: 'Contraste del texto', v: r.toFixed(1).replace('.', ',') + ':1', need: 'mínimo 4,5:1 (WCAG AA)' },
        { ok: ux.btn >= 44, t: 'Botón fácil de pulsar', v: ux.btn + ' px de alto', need: 'unos 44 px o más' },
        { ok: ux.hier >= BODY * 1.5, t: 'Jerarquía visual', v: 'título ' + (ux.hier / BODY).toFixed(1).replace('.', ',') + '× el texto', need: 'al menos 1,5×' },
        { ok: ux.space >= 16, t: 'Espaciado entre campos', v: ux.space + ' px', need: '16 px o más' }
      ];
      const n = checks.filter((c) => c.ok).length;
      $('#uxChecks').innerHTML = checks.map((c) => `<li class="${c.ok ? 'ok' : 'ko'}">${icon(c.ok ? 'i-check' : 'i-x')}<div><b>${c.t}</b><span>${c.v} · ${c.need}</span></div></li>`).join('');
      const ring = $('#uxRing');
      ring.style.setProperty('--p', (n / 4) * 100);
      ring.setAttribute('aria-label', `${n} de 4 pautas cumplidas`);
      $('#uxScore').textContent = n + '/4';
      state.ux = ux; save();
    }
    Object.entries(inputs).forEach(([k, el]) => el.addEventListener('input', () => { ux[k] = Number(el.value); render(); }));
    function animateTo(target) {
      if (!gsap || reduced()) { Object.assign(ux, target); render(); return; }
      const o = Object.assign({}, ux);
      gsap.to(o, Object.assign({ duration: 1.1, ease: 'power3.inOut', onUpdate: () => { Object.keys(target).forEach((k) => { ux[k] = Math.round(o[k]); }); render(); } }, target));
    }
    $('#uxFix').addEventListener('click', () => animateTo(GOOD));
    $('#uxFromA').addEventListener('click', () => animateTo(A));
    render();
  })();

  /* 3. CAPAS EN PROFUNDIDAD =============================================== */
  (function layers3d() {
    const stage = $('#l3dStage');
    if (!stage) return;
    const scene = $('#l3dScene');
    const planes = $$('.l3d__plane', scene);
    const VIEWS = { iso: { rx: 56, ry: 0, rz: -38 }, front: { rx: 0, ry: 0, rz: 0 }, side: { rx: 12, ry: 64, rz: 0 } };
    const cam = Object.assign({}, VIEWS.iso);
    let sep = 70;
    let hl = null;
    const names = planes.map((p) => p.querySelector('.l3d__label').textContent);
    $('#l3dList').innerHTML = planes.map((p, i) => i).reverse().map((i) => `<li><button type="button" data-l3d="${i}"><span class="l3d__z">${i}</span>${esc(names[i])}</button></li>`).join('');

    function apply() {
      scene.style.transform = `rotateX(${cam.rx}deg) rotateY(${cam.ry}deg) rotateZ(${cam.rz}deg)`;
      planes.forEach((p, i) => {
        const lift = hl === i ? 26 : 0;
        p.style.transform = `translateZ(${i * sep + lift}px)`;
        p.classList.toggle('is-hl', hl === i);
        p.classList.toggle('is-dim', hl !== null && hl !== i);
      });
      stage.classList.toggle('is-flat', sep < 12);
      $('#l3dSepOut').textContent = sep;
      $$('[data-l3d]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.l3d) === hl));
    }
    $('#l3dSep').addEventListener('input', (e) => { sep = Number(e.target.value); apply(); });
    $('#l3dList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-l3d]'); if (!b) return;
      const i = Number(b.dataset.l3d); hl = hl === i ? null : i; apply();
    });
    $$('[data-l3d-view]').forEach((b) => b.addEventListener('click', () => {
      const v = VIEWS[b.dataset.l3dView];
      if (gsap && !reduced()) gsap.to(cam, Object.assign({ duration: 0.9, ease: 'power3.inOut', onUpdate: apply }, v));
      else { Object.assign(cam, v); apply(); }
    }));
    // Girar arrastrando
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, rx: cam.rx, rz: cam.rz };
      stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging');
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      cam.rz = drag.rz + (e.clientX - drag.x) * 0.35;
      cam.rx = clamp(drag.rx - (e.clientY - drag.y) * 0.3, -10, 85);
      apply();
    });
    const end = () => { drag = null; stage.classList.remove('is-dragging'); };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    hooks.enter['capas-3d'] = () => {
      if (!gsap || reduced()) return;
      const o = { s: 0 };
      gsap.to(o, { s: Number($('#l3dSep').value), duration: 1.2, ease: 'expo.out', onUpdate: () => { sep = Math.round(o.s); apply(); } });
    };
    apply();
  })();

  /* 4. COMPONENTES: LÍNEAS ANIMADAS ======================================= */
  (function componentLines() {
    const svg = $('#cmpLines');
    if (!svg) return;
    const stageEl = svg.parentElement;
    function draw() {
      if (!stageEl.offsetWidth) return;
      const main = relRect($('.cmp-main .dl-btn'), stageEl);
      const sx = main.x + main.w / 2, sy = main.y + main.h + 6;
      const paths = $$('.cmp-instances .dl-btn').map((b, i) => {
        const r = relRect(b, stageEl);
        const ex = r.x + r.w / 2, ey = r.y - 6;
        const my = (sy + ey) / 2;
        return `<path class="cmp-line" d="M${sx} ${sy} C ${sx} ${my}, ${ex} ${my}, ${ex} ${ey}" style="--d:${i * 0.15}s"/><circle class="cmp-node" cx="${ex}" cy="${ey}" r="5"/>`;
      });
      svg.setAttribute('viewBox', `0 0 ${stageEl.offsetWidth} ${stageEl.offsetHeight}`);
      svg.innerHTML = `<circle class="cmp-node cmp-node--src" cx="${sx}" cy="${sy}" r="6"/>` + paths.join('');
    }
    function pulse() {
      draw();
      svg.classList.remove('is-pulse'); void svg.getBoundingClientRect(); svg.classList.add('is-pulse');
    }
    $('.cmp-controls').addEventListener('input', () => requestAnimationFrame(pulse));
    $('.cmp-controls').addEventListener('click', (e) => { if (e.target.closest('button')) requestAnimationFrame(pulse); });
    hooks.enter['demo-componentes'] = () => requestAnimationFrame(draw);
    FL.drawComponentLines = draw;
    setTimeout(draw, 300);
  })();

  /* 5. MODO PROTOTYPE ===================================================== */
  (function protoflow() {
    const board = $('#pfBoard');
    if (!board) return;
    const svg = $('#pfNoodles');
    const phoneWrap = $('#phone3d');
    const p3d = $('#p3d');
    const rot = { ry: -26, rx: 8 };
    const applyRot = () => { p3d.style.transform = `rotateX(${rot.rx}deg) rotateY(${rot.ry}deg)`; };

    function draw() {
      if (!board.offsetWidth) return;
      const out = [];
      $$('.pf-hot', board).forEach((h) => {
        const [from, to] = h.dataset.hot.split('>');
        const a = relRect(h, board);
        let d, ex, ey;
        if (to === 'back') {
          const t = relRect($(`.pf-screen[data-pf="panel"]`, board), board);
          const sx = a.x + a.w / 2, sy = a.y;
          ex = t.x + t.w * 0.5; ey = t.y - 8;
          d = `M${sx} ${sy} C ${sx} ${sy - 140}, ${ex} ${ey - 140}, ${ex} ${ey}`;
        } else {
          const t = relRect($(`.pf-screen[data-pf="${to}"]`, board), board);
          const sx = a.x + a.w, sy = a.y + a.h / 2;
          ex = t.x - 6; ey = t.y + 40;
          const dx = Math.max(60, (ex - sx) / 2);
          d = `M${sx} ${sy} C ${sx + dx} ${sy}, ${ex - dx} ${ey}, ${ex} ${ey}`;
        }
        const sx0 = to === 'back' ? a.x + a.w / 2 : a.x + a.w, sy0 = to === 'back' ? a.y : a.y + a.h / 2;
        out.push(`<g class="pf-link" data-link="${from}>${to}"><path class="pf-link__hit" d="${d}"/><path class="pf-link__line" d="${d}" marker-end="url(#pfArrow)"/><circle class="pf-link__node" cx="${sx0}" cy="${sy0}" r="7"/></g>`);
      });
      svg.setAttribute('viewBox', `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
      svg.innerHTML = `<defs><marker id="pfArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#0D99FF"/></marker></defs>` + out.join('');
    }
    function highlight(link) {
      $$('.pf-link', svg).forEach((g) => {
        const on = g.dataset.link === link;
        g.classList.toggle('is-active', on);
        if (on && gsap && !reduced()) {
          const line = $('.pf-link__line', g);
          const len = line.getTotalLength();
          gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out', onComplete: () => { line.style.strokeDasharray = ''; line.style.strokeDashoffset = ''; } });
        }
      });
    }
    FL.onProto = (cur, link) => { highlight(link); };
    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.pf-link'); if (!g || !FL.Proto) return;
      const [from, to] = g.dataset.link.split('>');
      const screens = from === 'login' ? ['login'] : from === 'panel' ? ['login', 'panel'] : ['login', 'panel', 'detail'];
      // Coloca el prototipo en la pantalla de origen y ejecuta la conexión
      $(`.pf-screen[data-pf="${screens[screens.length - 1]}"]`, board).click();
      FL.Proto.navigate(to);
    });

    // Girar el teléfono arrastrando (los toques en la pantalla siguen funcionando)
    let drag = null;
    phoneWrap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, ry: rot.ry, rx: rot.rx, moved: false, id: e.pointerId };
    });
    phoneWrap.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) { drag.moved = true; try { phoneWrap.setPointerCapture(drag.id); } catch (err) { /* nada */ } phoneWrap.classList.add('is-dragging'); }
      rot.ry = drag.ry + dx * 0.5; rot.rx = clamp(drag.rx - dy * 0.3, -35, 35); applyRot();
    });
    const end = () => {
      if (drag && drag.moved) phoneWrap.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
      drag = null; phoneWrap.classList.remove('is-dragging');
    };
    phoneWrap.addEventListener('pointerup', end); phoneWrap.addEventListener('pointercancel', end);

    $('#pfPlay').addEventListener('click', () => {
      if (FL.Proto) FL.Proto.reset();
      if (gsap && !reduced()) {
        gsap.timeline()
          .to(rot, { ry: 0, rx: 0, duration: 1, ease: 'expo.inOut', onUpdate: applyRot })
          .fromTo(p3d, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: 'back.out(2)' }, '-=0.3');
      } else { rot.ry = 0; rot.rx = 0; applyRot(); }
      setTimeout(() => highlight('login>panel'), 900);
    });
    hooks.enter.prototipo = () => { requestAnimationFrame(draw); };
    FL.drawNoodles = draw;
    // Permite que otra versión (Apple) gire el teléfono con el scroll
    FL.setPhoneRotation = (ry, rx) => { rot.ry = ry; rot.rx = rx; applyRot(); };
    applyRot();
    setTimeout(draw, 300);
  })();

  /* 6. SESIÓN COLABORATIVA SIMULADA ======================================= */
  (function collab() {
    const cv = $('#c2Canvas');
    if (!cv || !gsap) return;
    const A = $('#c2A'), B = $('#c2B'), C = $('#c2C');
    const sel = $('#c2Sel'), selName = $('#c2SelName');
    const btn = $('#c2Btn'), img = $('#c2Img'), title = $('#c2Title'), pin = $('#c2Pin');
    let tl = null;
    let played = false;

    // Coordenadas del centro de un elemento dentro del lienzo simulado
    const at = (el, ox = 0.5, oy = 0.5) => { const r = relRect(el, cv); return { x: r.x + r.w * ox, y: r.y + r.h * oy }; };
    const place = (cur, p) => gsap.set(cur, { x: p.x, y: p.y });
    function selectBox(el, who, color) {
      const r = relRect(el, cv);
      return { left: r.x - 4, top: r.y - 4, width: r.w + 8, height: r.h + 8, opacity: 1, '--c': color, onStart: () => { selName.textContent = who; } };
    }
    function log(text, who) {
      const list = $('#versionList');
      list.insertAdjacentHTML('afterbegin', `<li class="version-log"><span class="avatar" style="--c:${who.c}">${who.i}</span><div><b>${esc(text)}</b><small>Ahora · guardado automático</small></div></li>`);
      if (!reduced()) gsap.from(list.firstElementChild, { height: 0, opacity: 0, duration: 0.45, ease: 'power2.out' });
    }
    function comment() {
      $('#commentList').insertAdjacentHTML('beforeend', '<li><span class="avatar" style="--c:var(--orange)">P</span><div><b>Profe · ahora</b><p>¡Buen trabajo! Revisad el contraste del título antes de entregar.</p></div></li>');
      const l = $('#commentList'); l.scrollTop = l.scrollHeight;
    }
    function reset() {
      if (tl) { tl.kill(); tl = null; }
      gsap.set([btn, img, title], { clearProps: 'all' });
      gsap.set(sel, { opacity: 0 });
      gsap.set(pin, { scale: 0, opacity: 0 });
      place(A, { x: 90, y: 150 });
      place(B, { x: cv.offsetWidth - 210, y: 90 });
      place(C, { x: cv.offsetWidth - 190, y: cv.offsetHeight - 170 });
      $$('#versionList .version-log').forEach((li) => li.remove());
      setPlayLabel(false);
    }
    function setPlayLabel(on) {
      const b = $('#c2Play'); b.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play');
      b.querySelector('span').textContent = on ? 'Pausar sesión' : (played ? 'Repetir sesión' : 'Reproducir sesión');
    }
    function build() {
      reset();
      const ease = 'power2.inOut';
      tl = gsap.timeline({ onComplete: () => { played = true; setPlayLabel(false); tl = null; } });
      // Ana selecciona el botón y cambia su color
      tl.to(A, Object.assign({ duration: 1.1, ease }, at(btn, 0.7, 0.6)))
        .to(sel, Object.assign({ duration: 0.25 }, selectBox(btn, 'Ana', '#A259FF')))
        .to(A, { scale: 0.85, duration: 0.1, yoyo: true, repeat: 1 })
        .to(btn, { backgroundColor: '#A259FF', duration: 0.6 }, '+=0.3')
        .call(() => log('Ana cambió el color del botón', { c: '#A259FF', i: 'A' }))
        // Leo mueve la imagen
        .to(B, Object.assign({ duration: 1.1, ease }, at(img, 0.4, 0.5)), '+=0.2')
        .to(sel, Object.assign({ duration: 0.25 }, selectBox(img, 'Leo', '#0FA3E0')))
        .to([img, B], { y: '+=0', duration: 0.01 })
        .to(img, { backgroundPosition: '50% 20%', height: '+=18', duration: 0.7, ease })
        .call(() => log('Leo ajustó la imagen de cabecera', { c: '#0FA3E0', i: 'L' }))
        // La profesora deja un comentario en el título
        .to(sel, { opacity: 0, duration: 0.2 })
        .to(C, Object.assign({ duration: 1.2, ease }, at(title, 1.02, 0.4)), '-=0.1')
        .set(pin, at(title, 1.04, 0.1))
        .to(pin, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(3)' })
        .call(comment)
        .to(title, { color: '#111', duration: 0.3 })
        // Todos se dispersan
        .to(A, { x: 90, y: 150, duration: 1.2, ease }, '+=0.4')
        .to(B, { x: cv.offsetWidth - 180, y: cv.offsetHeight - 120, duration: 1.2, ease }, '<')
        .to(C, { x: cv.offsetWidth / 2 + 120, y: cv.offsetHeight - 170, duration: 1.2, ease }, '<');
      setPlayLabel(true);
    }
    $('#c2Play').addEventListener('click', () => {
      if (tl && tl.isActive()) { tl.pause(); setPlayLabel(false); return; }
      if (tl && tl.paused()) { tl.play(); setPlayLabel(true); return; }
      build();
    });
    $('#c2Reset').addEventListener('click', () => { played = false; reset(); });
    hooks.leave.colaboracion = () => { if (tl && tl.isActive()) { tl.pause(); setPlayLabel(false); } };
    FL.collabReset = reset;
    setTimeout(reset, 200);
  })();

  /* 7. FIDELIDAD: TRANSICIÓN CON PERSPECTIVA =============================== */
  $$('[data-fid]').forEach((b) => b.addEventListener('click', () => {
    if (!gsap || reduced()) return;
    gsap.fromTo('.fid__stage .phone', { rotateY: -32, rotateX: 10, z: -60 }, { rotateY: 0, rotateX: 0, z: 0, duration: 0.9, ease: 'expo.out' });
  }));

  /* 8. EFECTO MAGNÉTICO EN BOTONES DESTACADOS ============================= */
  (function magnetic() {
    if (!gsap) return;
    const R = 70;
    document.addEventListener('pointermove', (e) => {
      if (reduced()) return;
      const t = e.target.closest ? e.target.closest('[data-magnetic], .frame .btn--primary') : null;
      $$('.is-magnet').forEach((el) => { if (el !== t) { el.classList.remove('is-magnet'); gsap.to(el, { x: 0, y: 0, duration: 0.4, ease: 'elastic.out(1, .5)' }); } });
      if (!t) return;
      const r = t.getBoundingClientRect();
      const k = screenScale(t);
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) > R * k + r.width / 2) return;
      t.classList.add('is-magnet');
      gsap.to(t, { x: (dx / k) * 0.18, y: (dy / k) * 0.25, duration: 0.3, ease: 'power3.out' });
    }, { passive: true });
  })();
})();
