/* =============================================================================
   Efectos de sonido de la versión Apple
   - Se generan en el navegador con Web Audio: no hay archivos de audio.
   - Clic suave en botones, acierto y fallo en las actividades, fanfarria al
     terminar un reto y un barrido al avanzar parada a parada con el teclado.
   - Botón de altavoz en la barra (o tecla S) para silenciar; se recuerda.
   - El audio solo arranca tras el primer toque o clic (requisito de Safari/iOS).
============================================================================= */
(function () {
  'use strict';

  const KEY = 'figmaLab.apple.sound';
  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* sin almacenamiento */ }

  let ctx = null, master = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Nota simple con envolvente suave
  function tone(freq, start, dur, opts) {
    const o = Object.assign({ type: 'sine', vol: 0.5, to: null }, opts);
    const c = ctx, t = c.currentTime + start;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  // Ruido filtrado para el barrido de transición
  function whoosh(up) {
    const c = ctx, dur = 0.38, t = c.currentTime;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(up ? 400 : 1800, t);
    f.frequency.exponentialRampToValueAtTime(up ? 1800 : 400, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur);
  }

  const SOUNDS = {
    tap: () => tone(1250, 0, 0.05, { type: 'triangle', vol: 0.12, to: 900 }),
    toggle: () => { tone(660, 0, 0.06, { type: 'triangle', vol: 0.12 }); tone(990, 0.04, 0.07, { type: 'triangle', vol: 0.1 }); },
    correct: () => { tone(784, 0, 0.14, { vol: 0.35 }); tone(1175, 0.09, 0.26, { vol: 0.32 }); },
    wrong: () => { tone(330, 0, 0.16, { type: 'triangle', vol: 0.28, to: 250 }); tone(247, 0.12, 0.24, { type: 'triangle', vol: 0.24, to: 196 }); },
    success: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, i === 3 ? 0.55 : 0.18, { vol: 0.3 })),
    next: () => whoosh(true),
    prev: () => whoosh(false),
    pop: () => tone(520, 0, 0.09, { vol: 0.16, to: 780 })
  };

  function play(name) {
    if (muted || !SOUNDS[name]) return;
    if (!audio()) return;
    try { SOUNDS[name](); } catch (e) { /* nunca romper la página por un sonido */ }
  }

  /* Botón de silenciar ------------------------------------------------------ */
  const btn = document.getElementById('soundBtn');
  function renderBtn() {
    if (!btn) return;
    btn.classList.toggle('is-muted', muted);
    btn.setAttribute('aria-pressed', String(!muted));
    btn.title = muted ? 'Activar sonido (S)' : 'Silenciar sonido (S)';
    btn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido');
  }
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? 'off' : 'on'); } catch (e) { /* nada */ }
    renderBtn();
    if (!m) play('toggle');
    if (window.FL && FL.toast) FL.toast(m ? 'Sonido desactivado.' : 'Sonido activado.');
  }
  if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); setMuted(!muted); });
  renderBtn();

  /* Clics ------------------------------------------------------------------- */
  let lastGesture = 0;
  const RESULT = '[data-opt], [data-cl], [data-choose]'; // ya suenan como acierto/fallo
  document.addEventListener('pointerdown', () => { lastGesture = Date.now(); audio(); }, true);
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return; // ignora los clics que lanzan las propias animaciones
    lastGesture = Date.now();
    const t = e.target.closest('button, a[href^="#"], [role="tab"], [role="radio"], [role="switch"], .sw');
    if (!t || t === btn || t.closest(RESULT)) return;
    if (t.matches('[role="switch"], [aria-checked], .sw')) play('toggle');
    else play('tap');
  }, true);

  /* Teclado: barrido al cambiar de parada ------------------------------------ */
  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    lastGesture = Date.now();
    if (typing(t) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (t.closest && t.closest('#sim')) return;
    if (e.key === 's' || e.key === 'S') { setMuted(!muted); return; }
    const presenting = document.body.classList.contains('is-presenting');
    if (e.key === 'ArrowRight' || (presenting && (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !t.closest('button'))))) play('next');
    else if (e.key === 'ArrowLeft' || (presenting && (e.key === 'ArrowUp' || e.key === 'PageUp'))) play('prev');
  }, true);

  /* Resultados de las actividades -------------------------------------------- */
  // Solo suenan justo después de una acción, no al cargar respuestas guardadas.
  const recent = () => Date.now() - lastGesture < 900;
  let lastFeedback = 0;
  function feedback(name) {
    if (!recent()) return;
    const now = Date.now();
    if (now - lastFeedback < 120 && name !== 'success') return;
    lastFeedback = now;
    play(name);
  }

  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'attributes') {
        const el = m.target;
        if (el.id === 'compareFeedback') {
          if (el.classList.contains('is-good')) feedback('correct');
          else if (el.classList.contains('is-bad')) feedback('wrong');
        } else if (el.id === 'toast' && el.classList.contains('is-visible') && !(m.oldValue || '').includes('is-visible')) {
          if (/completad/i.test(el.textContent)) feedback('success');
        }
        continue;
      }
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.matches('.q-result') || n.querySelector('.q-result')) { feedback('success'); continue; }
        const ex = n.matches('.q-explain') ? n : n.querySelector('.q-explain');
        if (ex) { feedback(ex.classList.contains('ok') ? 'correct' : 'wrong'); continue; }
      }
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

  // Clasificar UI/UX: el veredicto se lee en el elemento que se acaba de pulsar
  document.addEventListener('click', (e) => {
    const b = e.isTrusted && e.target.closest('[data-cl]');
    if (!b || b.disabled) return;
    const i = b.dataset.cl;
    setTimeout(() => {
      const item = document.querySelector(`[data-cl="${i}"]`)?.closest('.cl-item');
      if (!item) return;
      if (item.classList.contains('is-right')) play('correct');
      else if (item.classList.contains('is-wrong')) play('wrong');
    }, 0);
  });

  window.FL = Object.assign(window.FL || {}, { sound: { play, setMuted, isMuted: () => muted } });
})();
