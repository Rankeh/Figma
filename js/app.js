/* ==========================================================================
   FIGMA LAB · Del diseño a la realidad
   Lógica de la presentación (JavaScript vanilla, sin dependencias)
   --------------------------------------------------------------------------
   Índice:
   1.  Utilidades y almacenamiento (localStorage)
   2.  Datos: capítulos y notas del expositor
   3.  Navegación entre diapositivas
   4.  Índice, expositor, ventana de notas, pantalla completa, reinicio
   5.  Teclado
   6.  Actividades:
       6.1 Antes / con Figma      6.2 Tarjetas desplegables
       6.3 Línea temporal         6.4 ¿UI o UX?
       6.5 Comparar interfaces    6.6 Simulador de Figma
       6.7 Componentes            6.8 Auto Layout
       6.9 Fidelidad              6.10 Prototipo navegable
       6.11 Colaboración          6.12 Taller
       6.13 Cuestionario
   7.  Arranque
   ========================================================================== */
(function () {
  'use strict';

  /* 1. UTILIDADES ========================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const clone = (obj) => JSON.parse(JSON.stringify(obj));
  const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const pad2 = (n) => String(n).padStart(2, '0');

  /* Almacenamiento: todo el progreso vive en una única clave.
     Se envuelve en try/catch porque localStorage puede no estar disponible
     (modo privado, file:// en algunos navegadores...). */
  const STORAGE_KEY = 'figmaLab.v1';
  const storage = {
    load() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (e) { return {}; } },
    save(data) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* sin persistencia */ } },
    clear() { try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* nada */ } }
  };

  const DEFAULT_STATE = {
    slide: 0,
    visited: [],
    presenterOpen: false,
    presenterName: '',
    timer: { elapsed: 0, startedAt: null },
    classify: {},
    compare: null,
    sim: null,
    cmp: null,
    al: null,
    ws: [],
    wsCurrent: 0,
    quiz: { index: 0, answers: [] }
  };
  const state = Object.assign(clone(DEFAULT_STATE), storage.load());

  let resetting = false;
  let saveTimeout = null;
  function save() {
    if (resetting) return;
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => storage.save(state), 120);
  }

  /* Mensaje flotante breve */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  /* 2. DATOS =============================================================== */
  const CHAPTERS = [
    { n: 0, title: 'Portada', short: 'Inicio', time: 1, color: '#F4F4F7' },
    { n: 1, title: '¿Qué es Figma?', short: 'Qué es', time: 4, color: '#F24E1E' },
    { n: 2, title: 'Figma y la digitalización', short: 'Digitalización', time: 4, color: '#FF7262' },
    { n: 3, title: 'UI y UX', short: 'UI · UX', time: 5, color: '#A259FF' },
    { n: 4, title: 'Conociendo Figma', short: 'Interfaz', time: 5, color: '#1ABCFE' },
    { n: 5, title: 'Componentes y Auto Layout', short: 'Componentes', time: 6, color: '#0ACF83' },
    { n: 6, title: 'Prototipado y colaboración', short: 'Prototipado', time: 6, color: '#F24E1E' },
    { n: 7, title: 'Taller práctico', short: 'Taller', time: 6, color: '#FF7262' },
    { n: 8, title: 'Evaluación y conclusiones', short: 'Evaluación', time: 4, color: '#A259FF' }
  ];
  const TOTAL_MIN = CHAPTERS.reduce((a, c) => a + c.time, 0);

  /* Notas del expositor por diapositiva (versión resumida del guion). */
  const NOTES = {
    'portada': {
      t: 1,
      say: ['Saludo y presentación: «Hoy no vamos a ver diapositivas: vamos a usar una pequeña plataforma interactiva».', 'Objetivo: entender qué es Figma, por qué es un ejemplo de digitalización y cómo se relaciona con DAM.', 'Avisar de que habrá actividades y un cuestionario final.'],
      ask: '¿Quién ha usado alguna vez Figma, Canva o una herramienta parecida?',
      demo: 'Pulsa «Comenzar» o la flecha →. El cronómetro arranca solo al salir de la portada.'
    },
    'que-es-figma': {
      t: 1.5,
      say: ['Definición corta: herramienta de diseño de interfaces, en el navegador y colaborativa.', 'Cuatro verbos: diseñar, prototipar, colaborar y entregar a desarrollo.', 'Analogía: «Figma es a diseñar pantallas lo que Google Docs a escribir documentos».', 'Ecosistema: FigJam, Dev Mode, plugins y Community.'],
      ask: '¿Qué ventajas tiene que algo funcione en el navegador?',
      demo: ''
    },
    'quien-lo-usa': {
      t: 1.5,
      say: ['No solo lo usan diseñadores: también desarrolladores, product managers, marketing y estudiantes.', 'Pulsa el interruptor «Con Figma» para mostrar cómo cambia cada problema.', 'Destaca el archivo «diseño_final_v3_DEFINITIVO(2)»: a todos nos ha pasado.'],
      ask: '¿Os ha pasado trabajar en grupo con varias versiones del mismo archivo?',
      demo: 'Alterna «Antes» / «Con Figma».'
    },
    'ejemplos': {
      t: 1,
      say: ['Tres tipos de proyecto: app móvil, página web y sistema de diseño.', 'Explica que un sistema de diseño es el «kit de piezas» (colores, tipografía, componentes) que comparte todo el producto.', 'Estos ejemplos están hechos con HTML y CSS: lo que se diseña se acaba programando.'],
      ask: '¿Qué app usáis a diario que os parezca bien diseñada?',
      demo: ''
    },
    'linea-temporal': {
      t: 2.5,
      say: ['Recorre las cinco etapas: papel → diseño digital → prototipado → nube → desarrollo.', 'Idea clave de digitalización: no es solo pasar del papel al ordenador, es cambiar cómo trabaja el equipo.', 'El papel sigue siendo útil para empezar: rápido y barato.'],
      ask: '¿En qué etapa creéis que se pierde más tiempo cuando no hay colaboración?',
      demo: 'Pulsa «Reproducir» para avanzar automáticamente o haz clic en cada etapa.'
    },
    'ventajas-limitaciones': {
      t: 1.5,
      say: ['Abre 2–3 ventajas y las 3 limitaciones; no hace falta leerlas todas.', 'Equilibrio: es una gran herramienta, pero depende de Internet, de un proveedor externo y exige aprender.', 'Privacidad: no subir datos personales reales a archivos compartidos.'],
      ask: '¿Qué pasaría si mañana Figma cambiara sus precios o cerrara?',
      demo: 'Pulsa las tarjetas para desplegar el ejemplo.'
    },
    'ui-ux': {
      t: 2,
      say: ['UI: lo que ves (colores, tipografía, botones). UX: lo que vives (facilidad, eficiencia, satisfacción).', 'Analogía del coche: volante y salpicadero (UI) frente a lo cómodo y seguro que es conducir (UX).', 'Son distintas pero están conectadas: una mala UI puede empeorar la UX.'],
      ask: 'Mini reto: que la clase decida UI o UX en voz alta antes de pulsar.',
      demo: 'Pulsa UI o UX en cada frase; el marcador cuenta aciertos.'
    },
    'actividad-ux': {
      t: 3,
      say: ['Contexto: reservar una sala de estudio en la biblioteca.', 'Votación a mano alzada: ¿A o B? Después pulsa la versión ganadora.', 'Muestra el análisis: A es más «bonita», pero B es más usable. Bonito no es lo mismo que usable.'],
      ask: '¿Qué cambiaríais de la versión A sin perder su estilo?',
      demo: 'Pulsa «Elijo la versión…» y luego «Mostrar análisis» para ver los puntos numerados.'
    },
    'interfaz-figma': {
      t: 5,
      say: ['Deja claro que es una simulación educativa, no el editor real.', 'Recorre los conceptos en orden: barra de herramientas, capas, lienzo y propiedades.', 'Después: frames, formas, textos, imágenes y colores.', 'Haz una edición en directo: cambia el título, el color del botón y añade un rectángulo.'],
      ask: '¿Dónde creéis que se cambia el color de un botón?',
      demo: 'Elige «Rectángulo» y haz clic dentro del frame. Arrastra elementos. Supr borra el seleccionado.'
    },
    'componentes': {
      t: 1.5,
      say: ['Componente principal = molde. Instancia = copia enlazada.', 'Puente con Programación: componente ≈ clase, instancia ≈ objeto.', 'Variantes: versiones de un mismo componente (primario, secundario, desactivado).', 'Auto Layout ≈ Flexbox en CSS o Row/Column en Compose.'],
      ask: 'Si cambio la clase, ¿qué pasa con los objetos? ¿Y si cambio el componente?',
      demo: ''
    },
    'demo-componentes': {
      t: 2.5,
      say: ['Cambia el texto, el color y el radio del componente principal: las tres instancias se actualizan.', 'Override: la instancia 3 mantiene su texto «Cancelar» aunque cambie el principal, pero hereda el color.', 'Cambia la variante para ver otro estilo del mismo componente.'],
      ask: '¿Cuánto tardaríais en cambiar 40 botones a mano?',
      demo: 'Desmarca el override para ver cómo la instancia 3 vuelve a heredar el texto.'
    },
    'demo-auto-layout': {
      t: 2,
      say: ['Alterna horizontal y vertical: el contenedor se reorganiza solo.', 'Cambia el texto del botón: la tarjeta crece («hug contents»).', 'Señala el código CSS y Compose generados: es exactamente lo que programaréis.'],
      ask: '¿Qué propiedad de CSS usaríais para separar elementos 16 px?',
      demo: 'Mueve los deslizadores de espaciado y padding; añade y quita elementos.'
    },
    'fidelidad': {
      t: 1.5,
      say: ['Wireframe: estructura. Alta fidelidad: aspecto final. Prototipo: interacción.', 'Cuanto antes detectas un problema, más barato es corregirlo.'],
      ask: '¿Por qué no empezar directamente en alta fidelidad?',
      demo: 'Cambia entre las tres pestañas sobre la misma pantalla.'
    },
    'prototipo': {
      t: 1.5,
      say: ['Navega: «Entrar» → Panel → pulsa la primera tarea → Detalle → «Volver».', 'Explica la tarjeta: desencadenante, acción y animación.', 'Pulsa fuera de una zona interactiva para ver cómo parpadean (como en Figma).'],
      ask: '¿Qué pantalla falta para que este flujo sea completo?',
      demo: 'Pide a un compañero que salga a usar el prototipo.'
    },
    'colaboracion': {
      t: 1.5,
      say: ['Comentarios anclados al diseño; se responden y se resuelven.', 'Edición multijugador: cursores con nombre en tiempo real.', 'Historial de versiones: volver atrás si algo sale mal.', 'Inspección y Dev Mode (según el plan): medidas y estilos para desarrollo.'],
      ask: '¿Qué ventaja tiene comentar sobre el diseño en vez de por WhatsApp?',
      demo: 'Escribe una respuesta en el hilo de comentarios y resuélvelo. Cambia de versión.'
    },
    'figma-y-dam': {
      t: 1.5,
      say: ['Recorre el flujo: diseño → handoff → desarrollo → pruebas.', 'Tabla: cada concepto de Figma tiene un equivalente aproximado en código.', 'Mensaje clave: Figma NO convierte automáticamente un diseño en una app funcional.'],
      ask: '¿En qué módulos de DAM podríais aplicar esto?',
      demo: ''
    },
    'taller': {
      t: 6,
      say: ['Cambia a Figma real con el botón «Abrir figma.com» (requiere conexión y cuenta).', 'Sigue los pasos marcándolos como hechos para que la clase vea el progreso.', 'Si falta tiempo: haz login + botón con componente + conexión de prototipo (pasos 2, 5 y 11).'],
      ask: '¿Qué nombre pondríais a cada capa para que un programador lo entienda?',
      demo: 'Ten preparado un archivo de respaldo por si falla la conexión.'
    },
    'cuestionario': {
      t: 2.5,
      say: ['Lee cada pregunta en voz alta y deja 10 segundos para pensar.', 'La clase vota; pulsa la opción más votada y comenta la explicación.'],
      ask: '',
      demo: 'Al terminar aparece la puntuación y el botón para reiniciar.'
    },
    'conclusiones': {
      t: 1,
      say: ['Resume ventajas, limitaciones y aplicaciones profesionales.', 'Frase final: diseñar antes de programar ahorra tiempo y pone a las personas en el centro.'],
      ask: '',
      demo: ''
    },
    'fuentes': {
      t: 0.5,
      say: ['Menciona que las fuentes priorizan la documentación oficial de Figma.', 'Agradece y abre turno de preguntas.'],
      ask: '¿Preguntas?',
      demo: ''
    }
  };

  /* 3. NAVEGACIÓN ========================================================= */
  const SLIDES = $$('.slide').map((el, i) => ({
    el, i,
    id: el.dataset.id,
    chapter: Number(el.dataset.chapter),
    title: el.dataset.title
  }));
  const N = SLIDES.length;
  const firstOfChapter = (n) => SLIDES.find((s) => s.chapter === n).i;
  const slideEnterHooks = {};
  const slideLeaveHooks = {};
  let current = -1;

  function go(index) {
    index = clamp(index, 0, N - 1);
    if (index === current) return;
    const prev = SLIDES[current];
    if (prev && slideLeaveHooks[prev.id]) slideLeaveHooks[prev.id]();
    // Tema editorial: dirección de la cortina y color de la página
    $('#stage').dataset.dir = index < current ? 'back' : 'fwd';
    const theme = SLIDES[index].el.dataset.theme;
    if (theme) document.body.dataset.theme = theme;
    current = index;

    SLIDES.forEach((s) => {
      const active = s.i === index;
      s.el.classList.toggle('is-active', active);
      s.el.classList.toggle('is-before', s.i < index);
      s.el.inert = !active;
      s.el.setAttribute('aria-hidden', String(!active));
    });
    const slide = SLIDES[index];
    slide.el.scrollTop = 0;
    if (window.matchMedia('(max-width: 1024px)').matches) window.scrollTo(0, 0);

    // Progreso guardado
    state.slide = index;
    if (!state.visited.includes(slide.id)) state.visited.push(slide.id);
    // El cronómetro arranca solo al salir de la portada por primera vez
    if (index > 0 && !state.timer.startedAt && state.timer.elapsed === 0) startTimer();
    save();

    try { history.replaceState(null, '', '#' + slide.id); } catch (e) { /* file:// */ }
    updateChrome();
    renderPresenter();
    renderPopup();
    if (slideEnterHooks[slide.id]) slideEnterHooks[slide.id]();
  }
  const next = () => go(current + 1);
  const prev = () => go(current - 1);

  /* Actualiza barra superior, inferior y progreso */
  function updateChrome() {
    const s = SLIDES[current];
    const ch = CHAPTERS[s.chapter];
    $('#chapterNum').textContent = pad2(ch.n);
    $('#chapterTitle').textContent = ch.title;
    $('#chapterTime').textContent = ch.time + ' min';
    $('#slideCounter').textContent = pad2(current + 1) + ' / ' + pad2(N);
    $('#slideTitle').textContent = s.title;
    const pct = (current / (N - 1)) * 100;
    $('#progressBar').style.width = pct + '%';
    $('#progress').setAttribute('aria-valuenow', String(Math.round(pct)));
    $('#btnPrev').disabled = current === 0;
    $('#btnNext').disabled = current === N - 1;
    $$('.chapter-dot').forEach((b) => {
      const n = Number(b.dataset.chapter);
      b.classList.toggle('is-active', n === s.chapter);
      b.classList.toggle('is-done', n < s.chapter);
      if (n === s.chapter) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    document.title = (current === 0 ? '' : s.title + ' · ') + 'Figma Lab';
  }

  /* Botones de capítulos en la barra inferior y marcas en la barra de progreso */
  function buildChapterNav() {
    const dots = $('#chapterDots');
    dots.innerHTML = CHAPTERS.map((c) => `
      <button type="button" class="chapter-dot" data-chapter="${c.n}" style="--c:${c.color}" title="${esc(c.title)} · ${c.time} min" aria-label="Capítulo ${c.n}: ${esc(c.title)}">
        <i></i>${c.n === 0 ? '' : pad2(c.n)}<span class="chapter-dot__name">${esc(c.short)}</span>
      </button>`).join('');
    dots.addEventListener('click', (e) => {
      const b = e.target.closest('.chapter-dot');
      if (b) go(firstOfChapter(Number(b.dataset.chapter)));
    });
    $('#progressTicks').innerHTML = CHAPTERS.slice(1)
      .map((c) => `<span style="left:${(firstOfChapter(c.n) / (N - 1)) * 100}%"></span>`).join('');
  }

  /* 4. ÍNDICE ============================================================= */
  const indexOverlay = $('#indexOverlay');
  let lastFocus = null;

  function renderIndex() {
    const s = SLIDES[current];
    $('#indexSummary').textContent = `${state.visited.length} de ${N} diapositivas vistas · ${TOTAL_MIN} min en total`;
    $('#indexGrid').innerHTML = CHAPTERS.map((c) => {
      const items = SLIDES.filter((x) => x.chapter === c.n);
      return `
        <section class="idx-ch${c.n === s.chapter ? ' is-current' : ''}" style="--c:${c.color}">
          <div class="idx-ch__top"><span class="idx-ch__num">${c.n === 0 ? 'INICIO' : 'CAP. ' + pad2(c.n)}</span>
          <span class="time-chip">${icon('i-clock')}${c.time} min</span></div>
          <h3>${esc(c.title)}</h3>
          <ul>${items.map((x) => `
            <li><button type="button" data-index-go="${x.i}" class="${x.i === current ? 'is-current' : ''} ${state.visited.includes(x.id) ? 'is-visited' : ''}">
              <i aria-hidden="true"></i>${esc(x.title)}<span class="sr-only">${state.visited.includes(x.id) ? ' (vista)' : ''}</span>
            </button></li>`).join('')}
          </ul>
        </section>`;
    }).join('');
  }
  function openIndex() {
    lastFocus = document.activeElement;
    renderIndex();
    indexOverlay.hidden = false;
    $('#btnIndex').setAttribute('aria-expanded', 'true');
    $('#indexClose').focus();
  }
  function closeIndex() {
    if (indexOverlay.hidden) return;
    indexOverlay.hidden = true;
    $('#btnIndex').setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  const toggleIndex = () => (indexOverlay.hidden ? openIndex() : closeIndex());

  indexOverlay.addEventListener('click', (e) => {
    const b = e.target.closest('[data-index-go]');
    if (b) { closeIndex(); go(Number(b.dataset.indexGo)); return; }
    if (e.target === indexOverlay) closeIndex();
  });
  // Mantiene el foco dentro del diálogo
  indexOverlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = $$('button, a[href], input', indexOverlay).filter((x) => !x.disabled);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  /* 4b. CRONÓMETRO ========================================================= */
  function elapsedMs() {
    const t = state.timer;
    return t.elapsed + (t.startedAt ? Date.now() - t.startedAt : 0);
  }
  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  function startTimer() { if (!state.timer.startedAt) { state.timer.startedAt = Date.now(); save(); updateTimer(); } }
  function pauseTimer() {
    if (state.timer.startedAt) {
      state.timer.elapsed += Date.now() - state.timer.startedAt;
      state.timer.startedAt = null; save(); updateTimer();
    }
  }
  function toggleTimer() { state.timer.startedAt ? pauseTimer() : startTimer(); }
  function resetTimer() { state.timer = { elapsed: 0, startedAt: null }; save(); updateTimer(); }

  function updateTimer() {
    const running = Boolean(state.timer.startedAt);
    const txt = fmt(elapsedMs());
    const el = $('#timerElapsed');
    el.textContent = txt;
    el.classList.toggle('is-running', running);
    const btn = $('#timerToggle');
    btn.innerHTML = icon(running ? 'i-pause' : 'i-play');
    btn.setAttribute('aria-label', running ? 'Pausar cronómetro' : 'Iniciar cronómetro');
    if (popupAlive()) {
      try {
        popup.document.getElementById('pn-timer').textContent = txt;
        popup.document.getElementById('pn-timer').className = running ? 'run' : '';
        popup.document.getElementById('pn-timer-btn').textContent = running ? 'Pausar' : 'Iniciar';
      } catch (e) { /* ventana cerrada */ }
    }
  }
  $('#timerToggle').addEventListener('click', toggleTimer);
  $('#timerReset').addEventListener('click', resetTimer);

  /* 4c. PANEL DEL EXPOSITOR =============================================== */
  const presenter = $('#presenter');

  /* Genera el HTML de las notas: se reutiliza en el panel y en la ventana */
  function notesHTML(slide) {
    const n = NOTES[slide.id] || { t: 0, say: [], ask: '', demo: '' };
    const ch = CHAPTERS[slide.chapter];
    const nxt = SLIDES[slide.i + 1];
    const list = (arr) => '<ul>' + arr.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
    return `
      <p class="pn-now">${esc(slide.title)}</p>
      <div class="pn-meta">
        <span>${ch.n === 0 ? 'Portada' : 'Capítulo ' + ch.n + ' · ' + esc(ch.title)}</span>
        <span class="t">Esta diapositiva: ${String(n.t).replace('.', ',')} min</span>
        <span>Capítulo: ${ch.time} min</span>
      </div>
      <div class="pn-block"><p>Qué decir</p>${list(n.say)}</div>
      ${n.ask ? `<div class="pn-block pn-block--ask"><p>Pregunta a la clase</p>${esc(n.ask)}</div>` : ''}
      ${n.demo ? `<div class="pn-block pn-block--demo"><p>Demostración</p>${esc(n.demo)}</div>` : ''}
      <p class="pn-next">${nxt ? 'Siguiente: <b>' + esc(nxt.title) + '</b>' : 'Última diapositiva'}</p>`;
  }
  function renderPresenter() {
    if (!presenter.classList.contains('is-open')) return;
    $('#presenterBody').innerHTML = notesHTML(SLIDES[current]);
  }
  function setPresenter(open) {
    state.presenterOpen = open;
    save();
    $('#btnPresenter').setAttribute('aria-pressed', String(open));
    document.body.classList.toggle('presenter-open', open);
    if (open) {
      presenter.hidden = false;
      void presenter.offsetWidth; // fuerza el reflujo para que se vea la transición
      presenter.classList.add('is-open');
      renderPresenter();
    } else {
      presenter.classList.remove('is-open');
      setTimeout(() => { if (!state.presenterOpen) presenter.hidden = true; }, 360);
    }
    // El simulador recalcula su escala cuando cambia el ancho disponible
    setTimeout(() => Sim && Sim.fit(), 380);
  }
  const togglePresenter = () => setPresenter(!state.presenterOpen);
  $('#btnPresenter').addEventListener('click', togglePresenter);
  $('#presenterClose').addEventListener('click', () => setPresenter(false));

  /* 4d. VENTANA DE NOTAS INDEPENDIENTE (segunda pantalla) ==================
     Se abre una ventana vacía del mismo origen y se escribe su contenido
     desde aquí. Sus botones llaman directamente a las funciones de esta página,
     así que funciona en Live Server, GitHub Pages y abriendo el archivo local. */
  let popup = null;
  const popupAlive = () => popup && !popup.closed;

  const POPUP_HTML = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<title>Notas del expositor · Figma Lab</title>
<style>
  *{box-sizing:border-box} body{margin:0;background:#0B0B0F;color:#F4F4F7;font:16px/1.5 "Inter","Segoe UI",system-ui,sans-serif;padding:20px;display:grid;grid-template-rows:auto 1fr auto;gap:16px;height:100vh}
  header{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
  #pn-counter{font-family:Consolas,monospace;background:#1E1E27;padding:4px 10px;border-radius:6px;color:#A3A3B3}
  #pn-timer{font:700 40px/1 Consolas,monospace;margin-left:auto} #pn-timer.run{color:#0ACF83}
  button{font:inherit;font-weight:600;color:#F4F4F7;background:#1E1E27;border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:10px 16px;cursor:pointer}
  button:hover{background:#282833} .primary{background:#F24E1E;border-color:transparent}
  main{display:grid;grid-template-columns:1.6fr 1fr;gap:16px;min-height:0}
  #pn-notes{overflow:auto;background:#16161D;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px;font-size:19px}
  .pn-now{font-size:26px;font-weight:700;margin:0 0 8px}
  .pn-meta{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}.pn-meta span{font-size:13px;padding:2px 10px;border-radius:99px;background:#1E1E27;color:#A3A3B3}.pn-meta .t{color:#0ACF83}
  .pn-block{padding:14px;border-radius:12px;background:#101016;border:1px solid rgba(255,255,255,.08);margin-bottom:12px}
  .pn-block>p:first-child{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#6E6E80}
  .pn-block ul{margin:0;padding-left:20px}.pn-block li{margin:4px 0}
  .pn-block--ask{border-color:rgba(26,188,254,.4)}.pn-block--demo{border-color:rgba(242,78,30,.4)}
  .pn-next{color:#A3A3B3}.pn-next b{color:#fff}
  aside{display:flex;flex-direction:column;gap:12px}
  .box{background:#16161D;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:16px}
  .box small{display:block;color:#6E6E80;font-size:12px;text-transform:uppercase;letter-spacing:.07em;font-weight:700}
  .box b{font-size:20px}
  footer{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  #pn-status{color:#FF7262;font-size:14px;margin-left:auto}
  @media(max-width:760px){main{grid-template-columns:1fr}}
</style></head><body>
<header><span id="pn-counter">01 / 20</span><strong id="pn-title">Figma Lab</strong><span id="pn-timer">00:00</span></header>
<main><section id="pn-notes" aria-live="polite"></section>
<aside>
  <div class="box"><small>Capítulo actual</small><b id="pn-chapter">—</b></div>
  <div class="box"><small>Tiempo orientativo del capítulo</small><b id="pn-time">—</b></div>
  <div class="box"><small>Objetivo total</small><b>${TOTAL_MIN} min</b></div>
  <div class="box"><small>Atajos</small>← → navegar · Esc cerrar</div>
</aside></main>
<footer><button id="pn-prev">← Anterior</button><button id="pn-next" class="primary">Siguiente →</button><button id="pn-timer-btn">Iniciar</button><span id="pn-status"></span></footer>
</body></html>`;

  function openPopup() {
    const w = window.open('', 'figmalab-notas', 'width=1000,height=720');
    if (!w) { toast('El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este sitio.'); return; }
    popup = w;
    try {
      // Se reescribe siempre para que los botones queden enlazados a esta página
      const d = popup.document;
      d.open(); d.write(POPUP_HTML); d.close();
      d.getElementById('pn-prev').addEventListener('click', prev);
      d.getElementById('pn-next').addEventListener('click', next);
      d.getElementById('pn-timer-btn').addEventListener('click', toggleTimer);
      d.addEventListener('keydown', onKey);
      renderPopup();
      updateTimer();
      popup.focus();
      toast('Notas abiertas. Arrastra esa ventana a tu segunda pantalla.');
    } catch (e) {
      toast('No se pudo preparar la ventana de notas.');
    }
  }
  function renderPopup() {
    if (!popupAlive()) return;
    try {
      const d = popup.document;
      const s = SLIDES[current];
      const ch = CHAPTERS[s.chapter];
      d.getElementById('pn-counter').textContent = pad2(current + 1) + ' / ' + pad2(N);
      d.getElementById('pn-title').textContent = s.title;
      d.getElementById('pn-chapter').textContent = ch.n === 0 ? 'Portada' : ch.n + ' · ' + ch.title;
      d.getElementById('pn-time').textContent = ch.time + ' min';
      d.getElementById('pn-notes').innerHTML = notesHTML(s);
      d.getElementById('pn-status').textContent = '';
    } catch (e) { /* la ventana aún no está lista */ }
  }
  // Si la página principal se recarga, avisa en la ventana de notas
  window.addEventListener('pagehide', () => {
    if (!popupAlive()) return;
    try { popup.document.getElementById('pn-status').textContent = 'Página principal recargada: pulsa «2.ª pantalla» para reconectar.'; } catch (e) { /* nada */ }
  });
  $('#btnPopout').addEventListener('click', openPopup);
  $('#presenterPopout').addEventListener('click', openPopup);

  /* 4e. PANTALLA COMPLETA ================================================= */
  function isFullscreen() { return Boolean(document.fullscreenElement || document.webkitFullscreenElement); }
  function toggleFullscreen() {
    const el = document.documentElement;
    try {
      if (!isFullscreen()) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!req) { toast('Tu navegador no permite pantalla completa. Prueba con F11.'); return; }
        const p = req.call(el);
        if (p && p.catch) p.catch(() => toast('No se pudo activar la pantalla completa. Prueba con F11.'));
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      }
    } catch (e) { toast('Pantalla completa no disponible.'); }
  }
  function onFullscreenChange() {
    const fs = isFullscreen();
    document.body.classList.toggle('is-fullscreen', fs);
    const b = $('#btnFullscreen');
    b.setAttribute('aria-pressed', String(fs));
    b.querySelector('use').setAttribute('href', fs ? '#i-shrink' : '#i-expand');
    b.querySelector('.icon-btn__label').textContent = fs ? 'Salir' : 'Pantalla completa';
    setTimeout(() => Sim && Sim.fit(), 200);
  }
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  $('#btnFullscreen').addEventListener('click', toggleFullscreen);

  /* 4f. REINICIO ========================================================== */
  $('#btnReset').addEventListener('click', () => {
    if (!window.confirm('¿Reiniciar la presentación?\n\nSe borrará el progreso guardado: diapositiva actual, actividades, pasos del taller, cuestionario y cronómetro.')) return;
    resetting = true;
    clearTimeout(saveTimeout);
    storage.clear();
    window.location.href = window.location.pathname + window.location.search;
  });

  /* Botones genéricos: [data-goto] e [data-open-index] */
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) { go(Number(g.dataset.goto)); return; }
    if (e.target.closest('[data-open-index]')) openIndex();
  });
  $('#btnIndex').addEventListener('click', openIndex);
  $('#indexClose').addEventListener('click', closeIndex);
  $('#btnPrev').addEventListener('click', prev);
  $('#btnNext').addEventListener('click', next);

  /* Nombre editable de la portada */
  const nameEl = $('#presenterName');
  if (state.presenterName) nameEl.textContent = state.presenterName;
  nameEl.addEventListener('input', () => { state.presenterName = nameEl.textContent.trim(); save(); });
  nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameEl.blur(); } });
  nameEl.addEventListener('focus', () => {
    // Selecciona el texto de ejemplo para sustituirlo fácilmente
    if (nameEl.textContent === 'Tu nombre') {
      const r = document.createRange(); r.selectNodeContents(nameEl);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    }
  });

  /* 5. TECLADO ============================================================ */
  function onKey(e) {
    const t = e.target;
    const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

    if (e.key === 'Escape') {
      if (!indexOverlay.hidden) { closeIndex(); return; }
      if (typing && t.blur) { t.blur(); return; }
      if (state.presenterOpen) { setPresenter(false); }
      return;
    }
    if (typing || e.altKey || e.ctrlKey || e.metaKey) return;

    // Con el índice abierto solo se atiende «I» para cerrarlo
    if (!indexOverlay.hidden) {
      if (e.key === 'i' || e.key === 'I') { e.preventDefault(); closeIndex(); }
      return;
    }

    switch (e.key) {
      case 'ArrowRight': case 'PageDown': e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(N - 1); break;
      case 'i': case 'I': e.preventDefault(); openIndex(); break;
      case 'n': case 'N': e.preventDefault(); togglePresenter(); break;
      case 'p': case 'P': e.preventDefault(); openPopup(); break;
      case 'f': case 'F': e.preventDefault(); toggleFullscreen(); break;
      case 'Delete': case 'Backspace':
        if (SLIDES[current].id === 'interfaz-figma' && Sim) { e.preventDefault(); Sim.deleteSelected(); }
        break;
      default: break;
    }
  }
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', () => {
    const i = SLIDES.findIndex((s) => '#' + s.id === window.location.hash);
    if (i >= 0) go(i);
  });

  /* 6. ACTIVIDADES ======================================================== */

  /* 6.1 Antes / con Figma ------------------------------------------------- */
  $$('[data-ba]').forEach((btn) => btn.addEventListener('click', () => {
    $('#beforeAfter').classList.toggle('is-after', btn.dataset.ba === 'after');
    $$('[data-ba]').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
  }));

  /* 6.2 Tarjetas desplegables (ventajas / limitaciones) -------------------- */
  $$('.reveal').forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
  }));

  /* 6.3 Línea temporal ---------------------------------------------------- */
  const TIMELINE = [
    {
      label: 'Papel', era: 'Punto de partida', icon: 'i-paper', color: '#F24E1E',
      title: 'Bocetos en papel',
      text: 'Las ideas se dibujan a mano con lápiz y pósits. Es rápido, barato y cualquiera puede participar. Sigue siendo una gran forma de empezar.',
      plus: 'Explorar muchas ideas en poco tiempo.', minus: 'Difícil de compartir, corregir y medir. No es interactivo.',
      visual: '<div class="tlv tlv-paper"><i></i><i></i><i></i><span class="postit">¿Botón más grande?</span></div>'
    },
    {
      label: 'Diseño digital', era: 'Software de escritorio', icon: 'i-monitor', color: '#FF7262',
      title: 'Diseño en el ordenador',
      text: 'Programas de edición gráfica instalados en cada equipo. Los diseños se guardan como archivos locales que se envían por correo o en un USB.',
      plus: 'Precisión: medidas y colores exactos.', minus: 'Archivos duplicados y versiones contradictorias.',
      visual: '<div class="tlv tlv-desktop"><div class="win"></div><div class="win"></div><div class="win"></div><span class="file">final_v7_ok.psd</span></div>'
    },
    {
      label: 'Prototipado', era: 'Pantallas enlazadas', icon: 'i-play', color: '#A259FF',
      title: 'Prototipos interactivos',
      text: 'Las pantallas se enlazan para simular la navegación. Así se prueba la idea con personas reales antes de escribir código.',
      plus: 'Detectar problemas pronto, cuando corregir es barato.', minus: 'Al principio requería herramientas separadas y exportar cada cambio.',
      visual: '<div class="tlv tlv-proto"><span class="scr"></span><span class="arr"></span><span class="scr"></span><span class="arr"></span><span class="scr"></span></div>'
    },
    {
      label: 'Nube', era: 'Colaboración en tiempo real', icon: 'i-cloud', color: '#1ABCFE',
      title: 'Colaboración en la nube',
      text: 'Herramientas como Figma llevan el diseño al navegador: un único archivo en la nube, editado por varias personas a la vez, con comentarios e historial de versiones.',
      plus: 'Una única fuente de verdad y feedback inmediato.', minus: 'Depende de la conexión y de un proveedor externo.',
      visual: `<div class="tlv tlv-cloud"><span class="frame"></span>${icon('i-cloud', 'ic ic-cloud')}
        <span class="cursor cursor--purple c-anim-1"><svg><use href="#i-cursor-fill"/></svg><span>Diseño</span></span>
        <span class="cursor cursor--green c-anim-2"><svg><use href="#i-cursor-fill"/></svg><span>Dev</span></span></div>`
    },
    {
      label: 'Desarrollo', era: 'Del diseño al código', icon: 'i-code', color: '#0ACF83',
      title: 'Entrega a desarrollo',
      text: 'El equipo de desarrollo inspecciona el diseño, consulta medidas y estilos, descarga recursos y lo programa con HTML, CSS, JavaScript, Kotlin, Java…',
      plus: 'Menos malentendidos entre diseño y programación.', minus: 'El código de referencia no sustituye a programar la lógica.',
      visual: `<div class="tlv tlv-dev"><span class="scr"><i></i><i></i><i></i></span>${icon('i-right')}<pre>.btn {\n  height: 48px;\n  radius: 12px;\n}</pre></div>`
    }
  ];
  const Timeline = (() => {
    const track = $('#timeline .timeline__track');
    if (!track) return null;
    let step = 0;
    let timer = null;
    track.insertAdjacentHTML('beforeend', TIMELINE.map((t, i) => `
      <button type="button" class="tl-node" role="tab" data-step="${i}" style="--c:${t.color}" aria-selected="false">
        <span class="tl-node__dot">${icon(t.icon)}</span>${esc(t.label)}<small>${esc(t.era)}</small>
      </button>`).join(''));
    const nodes = $$('.tl-node', track);

    function set(i) {
      step = clamp(i, 0, TIMELINE.length - 1);
      const t = TIMELINE[step];
      nodes.forEach((n, k) => {
        n.classList.toggle('is-active', k === step);
        n.classList.toggle('is-past', k < step);
        n.setAttribute('aria-selected', String(k === step));
      });
      $('#tlFill').style.width = (step / (TIMELINE.length - 1)) * 100 + '%';
      const d = $('#tlDetail');
      d.style.setProperty('--c', t.color);
      d.innerHTML = `
        <p class="tl-era">Etapa ${step + 1} de ${TIMELINE.length} · ${esc(t.era)}</p>
        <h3 class="tl-title">${esc(t.title)}</h3>
        <p class="tl-text">${esc(t.text)}</p>
        <div class="tl-cols"><div class="plus"><b>Lo que aporta</b>${esc(t.plus)}</div><div class="minus"><b>Su límite</b>${esc(t.minus)}</div></div>`;
      d.classList.remove('is-changing'); void d.offsetWidth; d.classList.add('is-changing');
      $('#tlVisual').innerHTML = t.visual;
      $('#tlPrev').disabled = step === 0;
      $('#tlNext').disabled = step === TIMELINE.length - 1;
    }
    function stop() {
      clearInterval(timer); timer = null;
      const b = $('#tlPlay');
      b.setAttribute('aria-pressed', 'false');
      b.querySelector('use').setAttribute('href', '#i-play');
      b.querySelector('span').textContent = 'Reproducir';
    }
    function play() {
      if (step === TIMELINE.length - 1) set(0);
      const b = $('#tlPlay');
      b.setAttribute('aria-pressed', 'true');
      b.querySelector('use').setAttribute('href', '#i-pause');
      b.querySelector('span').textContent = 'Pausar';
      timer = setInterval(() => {
        if (step >= TIMELINE.length - 1) { stop(); return; }
        set(step + 1);
      }, 3800);
    }
    track.addEventListener('click', (e) => {
      const n = e.target.closest('.tl-node');
      if (n) { stop(); set(Number(n.dataset.step)); }
    });
    $('#tlPrev').addEventListener('click', () => { stop(); set(step - 1); });
    $('#tlNext').addEventListener('click', () => { stop(); set(step + 1); });
    $('#tlPlay').addEventListener('click', () => (timer ? stop() : play()));
    set(0);
    return { stop };
  })();
  slideLeaveHooks['linea-temporal'] = () => Timeline && Timeline.stop();

  /* 6.4 ¿UI o UX? -------------------------------------------------------- */
  const CLASSIFY = [
    { t: 'El botón principal es naranja y tiene las esquinas redondeadas.', a: 'UI', why: 'Describe el aspecto visual de un elemento.' },
    { t: 'Reservar un libro requiere solo tres pasos.', a: 'UX', why: 'Habla del esfuerzo necesario para lograr un objetivo.' },
    { t: 'El título usa una tipografía de 32 px en negrita.', a: 'UI', why: 'La tipografía forma parte de la capa visual.' },
    { t: 'Si me equivoco, el mensaje me explica cómo solucionarlo.', a: 'UX', why: 'Recuperarse de un error es parte de la experiencia.' },
    { t: 'Todos los iconos tienen el mismo grosor de trazo.', a: 'UI', why: 'Es coherencia visual de la interfaz.' },
    { t: 'Mi abuela puede usar la app sin pedir ayuda.', a: 'UX', why: 'Facilidad de uso para personas distintas.' }
  ];
  function renderClassify() {
    const list = $('#classifyList');
    let score = 0;
    list.innerHTML = CLASSIFY.map((c, i) => {
      const ans = state.classify[i];
      const done = Boolean(ans);
      const right = ans === c.a;
      if (right) score++;
      const btn = (v) => {
        let cls = '';
        if (done && v === ans) cls = right ? 'is-right' : 'is-wrong';
        else if (done && v === c.a) cls = 'is-right';
        return `<button type="button" data-cl="${i}" data-v="${v}" class="${cls}" ${done ? 'disabled' : ''}>${v}</button>`;
      };
      return `<li class="cl-item ${done ? (right ? 'is-right' : 'is-wrong') : ''}">
        <p>${esc(c.t)}</p>
        <div class="cl-item__btns" role="group" aria-label="Clasificar">${btn('UI')}${btn('UX')}</div>
        ${done ? `<p class="cl-item__why">${right ? '✓ ' : '✗ Es ' + c.a + '. '}${esc(c.why)}</p>` : ''}
      </li>`;
    }).join('');
    $('#classifyScore').textContent = score;
    $('#classifyTotal').textContent = CLASSIFY.length;
  }
  $('#classifyList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cl]');
    if (!b || b.disabled) return;
    state.classify[b.dataset.cl] = b.dataset.v;
    save();
    renderClassify();
    if (Object.keys(state.classify).length === CLASSIFY.length) {
      toast('Reto completado: UI y UX son distintas, pero están conectadas.');
    }
  });
  $('#classifyReset').addEventListener('click', () => { state.classify = {}; save(); renderClassify(); });
  renderClassify();

  /* 6.5 Comparar interfaces ---------------------------------------------- */
  function renderCompare() {
    const fb = $('#compareFeedback');
    $$('[data-choose]').forEach((b) => b.classList.toggle('is-chosen', b.dataset.choose === state.compare));
    fb.classList.remove('is-good', 'is-bad');
    if (!state.compare) return;
    if (state.compare === 'B') {
      fb.classList.add('is-good');
      fb.innerHTML = `<p class="fb-title">¡Bien visto! La versión B</p>
        <p>Es menos llamativa, pero <b>se entiende a la primera</b>: sabes dónde estás, qué rellenar y qué pasará al pulsar el botón.</p>`;
    } else {
      fb.classList.add('is-bad');
      fb.innerHTML = `<p class="fb-title">La versión A es más llamativa…</p>
        <p>…pero tiene poco contraste, iconos sin texto y campos sin etiqueta. <b>Bonito no es lo mismo que usable.</b> La mejor UX es la de B.</p>`;
    }
  }
  function setAnalysis(on) {
    $('#compare').classList.toggle('show-analysis', on);
    $('#compareAnalysis').hidden = !on;
    const b = $('#compareAnalyze');
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('span').textContent = on ? 'Ocultar análisis' : 'Mostrar análisis';
  }
  $$('[data-choose]').forEach((b) => b.addEventListener('click', () => {
    state.compare = b.dataset.choose; save(); renderCompare();
  }));
  $('#compareAnalyze').addEventListener('click', () => setAnalysis(!$('#compare').classList.contains('show-analysis')));
  renderCompare();

  /* 6.6 Simulador de la interfaz de Figma --------------------------------
     Modelo de datos sencillo: un frame con una lista de nodos.
     Se renderiza todo a partir del modelo cada vez que cambia. */
  const Sim = (() => {
    const root = $('#sim');
    if (!root) return null;
    const frameEl = $('#simFrame');
    const wrap = $('.sim__frame-wrap', root);
    const canvas = $('#simCanvas');
    const layersEl = $('#simLayers');
    const propsEl = $('#simProps');
    const infoEl = $('#simInfo');
    const labelEl = $('#simFrameLabel');

    const DEFAULT_DOC = {
      frame: { name: 'Login', w: 280, h: 500, fill: '#FFFFFF' },
      items: [
        { id: 'n1', type: 'rect', name: 'Cabecera', x: 0, y: 0, w: 280, h: 150, fill: '#A259FF', radius: 0, opacity: 100 },
        { id: 'n2', type: 'ellipse', name: 'Avatar', x: 110, y: 115, w: 60, h: 60, fill: '#1ABCFE', opacity: 100 },
        { id: 'n3', type: 'text', name: 'Título', x: 24, y: 196, w: 232, h: 36, text: 'DAM Planner', size: 26, fill: '#1E1E1E', opacity: 100, align: 'center' },
        { id: 'n4', type: 'image', name: 'Ilustración', x: 24, y: 246, w: 232, h: 140, radius: 14, opacity: 100 },
        { id: 'n5', type: 'rect', name: 'Botón', x: 24, y: 416, w: 232, h: 48, fill: '#F24E1E', radius: 12, opacity: 100 },
        { id: 'n6', type: 'text', name: 'Texto botón', x: 24, y: 428, w: 232, h: 24, text: 'Entrar', size: 16, fill: '#FFFFFF', opacity: 100, align: 'center' }
      ]
    };
    const ICONS = { rect: 'i-rect', ellipse: 'i-ellipse', text: 'i-text', image: 'i-image' };
    const TYPE_NAME = { rect: 'Rectángulo', ellipse: 'Elipse', text: 'Texto', image: 'Imagen', frame: 'Frame' };
    const PALETTE = ['#F24E1E', '#FF7262', '#A259FF', '#1ABCFE', '#0ACF83', '#1E1E1E', '#FFFFFF'];

    const INFO = {
      toolbar: ['Barra de herramientas', 'Reúne las herramientas para crear y editar: mover, frame, formas, texto, imagen y comentarios. En Figma real cada una tiene atajo de teclado (V, F, R, O, T, C).'],
      layers: ['Panel de capas', 'Muestra todos los elementos en forma de árbol. Lo que está más arriba en la lista se ve por encima en el lienzo. Nombrar bien las capas ayuda mucho a quien programa.'],
      canvas: ['Lienzo', 'El espacio de trabajo, prácticamente infinito. Aquí se colocan los frames. En Figma real puedes hacer zoom y moverte libremente.'],
      properties: ['Panel de propiedades', 'Muestra y modifica lo que tengas seleccionado: posición, tamaño, color, radio, opacidad, texto… En Figma real tiene pestañas como Design y Prototype.'],
      frame: ['Frame', 'Un contenedor, normalmente del tamaño de una pantalla (móvil, tablet o escritorio). Equivale a una «pantalla» de tu app. En Figma real se crea con F y tiene tamaños predefinidos.'],
      shapes: ['Formas', 'Rectángulos, elipses, líneas, polígonos… Son la base de botones, tarjetas, fondos o avatares. Elige Rectángulo o Elipse y haz clic dentro del frame para crear una.'],
      rect: ['Rectángulo (R)', 'Haz clic dentro del frame para añadir un rectángulo. Luego cambia su color y su radio de esquina en el panel de propiedades.'],
      ellipse: ['Elipse (O)', 'Haz clic dentro del frame para añadir una elipse. Útil para avatares, indicadores o iconos.'],
      text: ['Texto (T)', 'Capas de texto con contenido, tamaño y color. Selecciona un texto y edítalo en el panel de propiedades, o elige la herramienta y haz clic en el frame.'],
      image: ['Imágenes', 'En Figma las imágenes se aplican como relleno (fill) de una forma. Se pueden arrastrar desde el ordenador. Aquí se usa una ilustración local.'],
      color: ['Colores', 'El color se aplica como relleno (fill) o borde (stroke). Lo recomendable es guardarlo como estilo o variable para reutilizarlo en todo el proyecto.'],
      move: ['Mover (V)', 'La herramienta por defecto: selecciona elementos y arrástralos para moverlos.'],
      comment: ['Comentarios (C)', 'En Figma real haces clic sobre el diseño para dejar un comentario anclado a ese punto. Lo veremos en el capítulo 6.'],
      position: ['Posición X / Y', 'Coordenadas del elemento respecto a la esquina superior izquierda de su frame, en píxeles.'],
      size: ['Tamaño W / H', 'Ancho (width) y alto (height) en píxeles. Son los valores que el equipo de desarrollo trasladará al código.'],
      radius: ['Radio de esquina', 'Redondea las esquinas. En CSS equivale a border-radius.'],
      opacity: ['Opacidad', 'Transparencia del elemento, de 0 % (invisible) a 100 % (opaco).'],
      content: ['Contenido del texto', 'Escribe aquí y el texto se actualiza en el lienzo al momento.']
    };

    /* Recupera el documento guardado si es válido */
    let doc = (state.sim && state.sim.frame && Array.isArray(state.sim.items)) ? clone(state.sim) : clone(DEFAULT_DOC);
    let selected = null;
    let tool = 'move';
    let scale = 1;
    let drag = null;

    const find = (id) => doc.items.find((it) => it.id === id);
    const isCreate = (t) => ['rect', 'ellipse', 'text', 'image'].includes(t);
    const persist = () => { state.sim = doc; save(); };

    function info(key, extra) {
      const d = INFO[key];
      if (!d) return;
      infoEl.innerHTML = `<span class="sim__info-icon">${icon('i-info')}</span><div><b>${esc(d[0])}.</b> ${esc(d[1])}${extra ? ' ' + esc(extra) : ''}</div>`;
      infoEl.classList.remove('is-new'); void infoEl.offsetWidth; infoEl.classList.add('is-new');
    }
    function flash(el) {
      if (!el) return;
      el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
      setTimeout(() => el.classList.remove('is-flash'), 1500);
    }

    function nodeHTML(it) {
      const sel = it.id === selected;
      let style = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;opacity:${it.opacity / 100};`;
      if (it.type === 'text') style += `color:${it.fill};font-size:${it.size}px;justify-content:${it.align === 'center' ? 'center' : 'flex-start'};text-align:${it.align || 'left'};`;
      else if (it.type === 'image') style += `border-radius:${it.radius}px;`;
      else style += `background:${it.fill};` + (it.type === 'rect' ? `border-radius:${it.radius}px;` : '');
      const handles = sel ? `<span class="sh tl"></span><span class="sh tr"></span><span class="sh bl"></span><span class="sh br"></span><span class="sz">${Math.round(it.w)} × ${Math.round(it.h)}</span>` : '';
      return `<div class="sim-node sim-node--${it.type}${sel ? ' is-selected' : ''}" data-id="${it.id}" style="${style}" role="img" aria-label="${esc(TYPE_NAME[it.type] + ': ' + it.name)}">${it.type === 'text' ? esc(it.text) : ''}${handles}</div>`;
    }

    function renderCanvas() {
      frameEl.style.width = doc.frame.w + 'px';
      frameEl.style.height = doc.frame.h + 'px';
      frameEl.style.background = doc.frame.fill;
      frameEl.classList.toggle('is-selected', selected === 'frame');
      frameEl.classList.toggle('tool-create', isCreate(tool));
      labelEl.textContent = doc.frame.name;
      labelEl.classList.toggle('is-selected', selected === 'frame');
      frameEl.innerHTML = doc.items.map(nodeHTML).join('');
      renderLayers();
      fit();
    }

    function renderLayers() {
      const row = (id, ic, name, cls) => `<li class="${cls}"><button type="button" data-layer="${id}" class="${selected === id ? 'is-selected' : ''}" aria-pressed="${selected === id}">${icon(ic)}${esc(name)}</button></li>`;
      layersEl.innerHTML = row('frame', 'i-frame', doc.frame.name, 'is-frame') +
        doc.items.slice().reverse().map((it) => row(it.id, ICONS[it.type], it.name, 'is-child')).join('');
    }

    function renderProps() {
      if (!selected) {
        propsEl.innerHTML = `<div class="sim-empty"><p class="sim__panel-title" style="padding:0">Diseño</p>
          <p>Nada seleccionado.</p><p>Selecciona un elemento del lienzo o del panel de capas para ver y editar sus propiedades.</p></div>`;
        return;
      }
      const isFrame = selected === 'frame';
      const it = isFrame ? doc.frame : find(selected);
      if (!it) { selected = null; renderProps(); return; }
      const type = isFrame ? 'frame' : it.type;
      const num = (prop, label, min, max) => `<label><span>${label}</span><input type="number" data-prop="${prop}" value="${Math.round(it[prop])}" min="${min}" max="${max}" aria-label="${label}"></label>`;
      const range = (prop, label, min, max, unit = '') => `<div class="range-row"><span>${label}</span><input type="range" data-prop="${prop}" min="${min}" max="${max}" value="${it[prop]}" aria-label="${label}"><output data-out="${prop}">${it[prop]}${unit}</output></div>`;

      let html = `<div class="sim-props-section"><p>${esc(it.name)}<span class="sim-props-type">${TYPE_NAME[type]}</span></p></div>`;
      if (!isFrame) html += `<div class="sim-props-section" data-group="position"><p>Posición</p><div class="sim-grid2">${num('x', 'X', -500, 800)}${num('y', 'Y', -500, 1000)}</div></div>`;
      html += `<div class="sim-props-section" data-group="size"><p>Tamaño</p><div class="sim-grid2">${num('w', 'W', 8, 800)}${num('h', 'H', 8, 1000)}</div></div>`;
      if (type === 'text') {
        html += `<div class="sim-props-section" data-group="content"><p>Texto</p>
          <textarea data-prop="text" rows="2" aria-label="Contenido del texto">${esc(it.text)}</textarea>
          ${range('size', 'Tamaño', 10, 48, ' px')}</div>`;
      }
      if (type !== 'image') {
        html += `<div class="sim-props-section" data-group="color" id="simFillSection"><p>Relleno (fill)</p><div class="sim-fill">
          ${PALETTE.map((c) => `<button type="button" data-fill="${c}" style="--c:${c}" class="${it.fill.toUpperCase() === c ? 'is-active' : ''}" aria-label="Color ${c}"></button>`).join('')}
          <input type="color" data-prop="fill" value="${it.fill}" aria-label="Elegir otro color"><code data-out="fill">${it.fill.toUpperCase()}</code></div></div>`;
      }
      if (type === 'rect' || type === 'image') html += `<div class="sim-props-section" data-group="radius"><p>Esquinas</p>${range('radius', 'Radio', 0, 60, '')}</div>`;
      if (!isFrame) {
        html += `<div class="sim-props-section" data-group="opacity"><p>Capa</p>${range('opacity', 'Opacidad', 0, 100, ' %')}
          <button type="button" class="sim-del" data-del>${icon('i-trash')}Eliminar</button></div>`;
      }
      propsEl.innerHTML = html;
    }

    function renderAll() { renderCanvas(); renderProps(); }

    function select(id) {
      selected = id;
      renderAll();
    }

    function setTool(t) {
      tool = t;
      $$('.sim-tool[data-tool]', root).forEach((b) => {
        const on = b.dataset.tool === t;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      frameEl.classList.toggle('tool-create', isCreate(t));
    }

    let counter = doc.items.reduce((m, it) => Math.max(m, Number(it.id.slice(1)) || 0), 0);
    function createAt(type, x, y) {
      const sizes = { rect: [96, 64], ellipse: [64, 64], text: [170, 30], image: [160, 100] };
      const [w, h] = sizes[type];
      counter++;
      const same = doc.items.filter((i) => i.type === type).length + 1;
      const it = {
        id: 'n' + counter, type, name: TYPE_NAME[type] + ' ' + same,
        x: Math.round(clamp(x - w / 2, 0, doc.frame.w - w)),
        y: Math.round(clamp(y - h / 2, 0, doc.frame.h - h)),
        w, h, opacity: 100
      };
      if (type === 'rect') Object.assign(it, { fill: '#0ACF83', radius: 10 });
      if (type === 'ellipse') Object.assign(it, { fill: '#FF7262' });
      if (type === 'text') Object.assign(it, { text: 'Nuevo texto', size: 18, fill: '#1E1E1E', align: 'left' });
      if (type === 'image') Object.assign(it, { radius: 10 });
      doc.items.push(it);
      setTool('move');
      select(it.id);
      persist();
      info(type, 'Creado: «' + it.name + '». Ahora puedes editarlo a la derecha o arrastrarlo.');
      if (type === 'text') { const ta = $('textarea[data-prop="text"]', propsEl); if (ta) { ta.focus(); ta.select(); } }
    }

    function deleteSelected() {
      if (!selected || selected === 'frame') { toast('Selecciona un elemento (no el frame) para eliminarlo.'); return; }
      const it = find(selected);
      doc.items = doc.items.filter((i) => i.id !== selected);
      select(null);
      persist();
      if (it) toast('Eliminado: ' + it.name);
    }

    /* Escala el frame para que quepa siempre en el lienzo */
    function fit() {
      const cw = canvas.clientWidth - 40;
      const ch = canvas.clientHeight - 90;
      if (cw <= 0 || ch <= 0) return;
      scale = clamp(Math.min(1.3, cw / doc.frame.w, ch / doc.frame.h), 0.35, 1.3);
      frameEl.style.transformOrigin = '0 0';
      frameEl.style.transform = `scale(${scale})`;
      wrap.style.width = doc.frame.w * scale + 'px';
      wrap.style.height = doc.frame.h * scale + 'px';
    }

    /* ----- Eventos ----- */
    frameEl.addEventListener('pointerdown', (e) => {
      const r = frameEl.getBoundingClientRect();
      const px = (e.clientX - r.left) / scale;
      const py = (e.clientY - r.top) / scale;
      if (isCreate(tool)) { e.preventDefault(); createAt(tool, px, py); return; }
      const nodeEl = e.target.closest('.sim-node');
      if (!nodeEl) { select('frame'); info('frame'); return; }
      const id = nodeEl.dataset.id;
      const it = find(id);
      if (selected !== id) { select(id); info(it.type === 'rect' || it.type === 'ellipse' ? 'shapes' : it.type); }
      drag = { id, startX: px, startY: py, ox: it.x, oy: it.y, moved: false };
      try { frameEl.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      e.preventDefault();
    });
    frameEl.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const r = frameEl.getBoundingClientRect();
      const px = (e.clientX - r.left) / scale;
      const py = (e.clientY - r.top) / scale;
      const it = find(drag.id);
      if (!it) return;
      it.x = Math.round(drag.ox + px - drag.startX);
      it.y = Math.round(drag.oy + py - drag.startY);
      drag.moved = true;
      const el = frameEl.querySelector(`[data-id="${drag.id}"]`);
      if (el) { el.style.left = it.x + 'px'; el.style.top = it.y + 'px'; }
      const ix = $('input[data-prop="x"]', propsEl); if (ix) ix.value = it.x;
      const iy = $('input[data-prop="y"]', propsEl); if (iy) iy.value = it.y;
    });
    const endDrag = () => { if (drag && drag.moved) persist(); drag = null; };
    frameEl.addEventListener('pointerup', endDrag);
    frameEl.addEventListener('pointercancel', endDrag);

    // Clic en el lienzo vacío: deselecciona
    canvas.addEventListener('pointerdown', (e) => {
      if (e.target === canvas || e.target.classList.contains('sim__hint')) { select(null); info('canvas'); }
    });
    labelEl.addEventListener('click', () => { select('frame'); info('frame'); });

    // Herramientas
    $$('.sim-tool[data-tool]', root).forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.tool;
      if (t === 'frame') { setTool('move'); select('frame'); info('frame', 'En esta simulación hay un único frame: ya lo tienes seleccionado.'); flash(frameEl); return; }
      if (t === 'comment') { setTool('move'); info('comment'); return; }
      setTool(t);
      info(t);
    }));
    $('#simReset').addEventListener('click', () => {
      doc = clone(DEFAULT_DOC); counter = 6; setTool('move'); select(null); persist();
      info('canvas', 'Lienzo restablecido al ejemplo inicial.');
    });

    // Capas
    layersEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-layer]');
      if (!b) return;
      const id = b.dataset.layer;
      select(id);
      if (id === 'frame') info('frame');
      else { const it = find(id); info(it.type === 'rect' || it.type === 'ellipse' ? 'shapes' : it.type); }
    });

    // Propiedades: entradas numéricas, rangos, texto y color
    propsEl.addEventListener('input', (e) => {
      const prop = e.target.dataset.prop;
      if (!prop || !selected) return;
      const obj = selected === 'frame' ? doc.frame : find(selected);
      if (!obj) return;
      let v = e.target.value;
      if (e.target.type === 'number' || e.target.type === 'range') {
        v = Number(v);
        if (Number.isNaN(v)) return;
        if (prop === 'w' || prop === 'h') v = clamp(v, 8, prop === 'w' ? 800 : 1000);
      }
      obj[prop] = v;
      const out = $(`[data-out="${prop}"]`, propsEl);
      if (out) out.textContent = prop === 'fill' ? String(v).toUpperCase() : v + (prop === 'opacity' ? ' %' : prop === 'size' ? ' px' : '');
      if (prop === 'fill') $$('[data-fill]', propsEl).forEach((b) => b.classList.toggle('is-active', b.dataset.fill === String(v).toUpperCase()));
      renderCanvas();
      persist();
    });
    propsEl.addEventListener('click', (e) => {
      const f = e.target.closest('[data-fill]');
      if (f && selected) {
        const obj = selected === 'frame' ? doc.frame : find(selected);
        obj.fill = f.dataset.fill;
        renderAll(); persist(); info('color');
        return;
      }
      if (e.target.closest('[data-del]')) deleteSelected();
    });
    propsEl.addEventListener('focusin', (e) => {
      const g = e.target.closest('[data-group]');
      if (g) info(g.dataset.group);
    });

    // Chips de conceptos: explican y resaltan la zona correspondiente
    $$('.sim-concept').forEach((b) => b.addEventListener('click', () => {
      $$('.sim-concept').forEach((x) => x.classList.toggle('is-active', x === b));
      const c = b.dataset.concept;
      const area = (name) => $(`[data-area="${name}"]`, root);
      const firstOf = (types) => doc.items.find((i) => types.includes(i.type));
      switch (c) {
        case 'toolbar': case 'layers': case 'canvas': case 'properties':
          info(c); flash(area(c)); break;
        case 'frame': select('frame'); info('frame'); flash(frameEl); break;
        case 'shapes': { const it = firstOf(['rect', 'ellipse']); if (it) select(it.id); info('shapes'); flash($('[data-tool="rect"]', root)); break; }
        case 'text': { const it = firstOf(['text']); if (it) select(it.id); info('text'); flash($('[data-group="content"]', propsEl)); break; }
        case 'image': { const it = firstOf(['image']); if (it) select(it.id); info('image'); flash($('[data-tool="image"]', root)); break; }
        case 'color': { const it = firstOf(['rect', 'ellipse']) ; select(it ? it.id : 'frame'); info('color'); flash($('#simFillSection')); break; }
        default: break;
      }
    }));

    window.addEventListener('resize', fit);
    renderAll();
    return { fit, deleteSelected };
  })();
  slideEnterHooks['interfaz-figma'] = () => requestAnimationFrame(() => Sim && Sim.fit());

  /* 6.7 Componentes e instancias ----------------------------------------- */
  const CMP_DEFAULT = { text: 'Guardar', color: '#A259FF', radius: 10, pad: 20, variant: 'primary', override: true };
  const cmp = Object.assign(clone(CMP_DEFAULT), state.cmp || {});
  function renderCmp(animate) {
    $$('.dl-btn').forEach((btn) => {
      const isOverride = Boolean(btn.dataset.override) && cmp.override;
      btn.querySelector('.dl-btn__label').textContent = isOverride ? btn.dataset.override : (cmp.text || ' ');
      btn.style.setProperty('--btn-color', cmp.color);
      btn.style.setProperty('--btn-radius', cmp.radius + 'px');
      btn.style.setProperty('--btn-pad', cmp.pad + 'px');
      btn.dataset.variant = cmp.variant;
      btn.classList.toggle('is-override', isOverride);
      if (animate) { btn.classList.remove('is-updated'); void btn.offsetWidth; btn.classList.add('is-updated'); }
    });
    $('#cmpRadiusOut').textContent = cmp.radius;
    $('#cmpPadOut').textContent = cmp.pad;
    $$('.cmp-demo .swatch').forEach((s) => {
      const on = s.dataset.color === cmp.color;
      s.classList.toggle('is-active', on); s.setAttribute('aria-checked', String(on));
    });
    $$('[data-variant]').forEach((s) => {
      if (!s.classList.contains('seg__opt')) return;
      const on = s.dataset.variant === cmp.variant;
      s.classList.toggle('is-active', on); s.setAttribute('aria-checked', String(on));
    });
    state.cmp = cmp; save();
  }
  $('#cmpText').value = cmp.text;
  $('#cmpRadius').value = cmp.radius;
  $('#cmpPad').value = cmp.pad;
  $('#cmpOverride').checked = cmp.override;
  $('#cmpText').addEventListener('input', (e) => { cmp.text = e.target.value; renderCmp(true); });
  $('#cmpRadius').addEventListener('input', (e) => { cmp.radius = Number(e.target.value); renderCmp(false); });
  $('#cmpPad').addEventListener('input', (e) => { cmp.pad = Number(e.target.value); renderCmp(false); });
  $('#cmpOverride').addEventListener('change', (e) => { cmp.override = e.target.checked; renderCmp(true); });
  $$('.cmp-demo .swatch').forEach((s) => s.addEventListener('click', () => { cmp.color = s.dataset.color; renderCmp(true); }));
  $$('.cmp-demo .seg__opt[data-variant]').forEach((s) => s.addEventListener('click', () => { cmp.variant = s.dataset.variant; renderCmp(true); }));
  renderCmp(false);

  /* 6.8 Auto Layout ------------------------------------------------------- */
  const AL_DEFAULT = { dir: 'row', gap: 16, pad: 20, align: 'center', label: 'Ver tarea', extra: 0, lang: 'css' };
  const al = Object.assign(clone(AL_DEFAULT), state.al || {});
  const ALIGN_CSS = { start: 'flex-start', center: 'center', end: 'flex-end' };
  const ALIGN_ROW = { start: 'Alignment.Top', center: 'Alignment.CenterVertically', end: 'Alignment.Bottom' };
  const ALIGN_COL = { start: 'Alignment.Start', center: 'Alignment.CenterHorizontally', end: 'Alignment.End' };

  function alCode() {
    const s = (cls, txt) => `<span class="${cls}">${esc(txt)}</span>`;
    if (al.lang === 'css') {
      return [
        s('tk-c', '/* Tarjeta con Auto Layout */'),
        s('tk-k', '.tarjeta') + ' {',
        '  ' + s('tk-p', 'display') + ': ' + s('tk-v', 'flex') + ';',
        '  ' + s('tk-p', 'flex-direction') + ': ' + s('tk-v', al.dir) + ';',
        '  ' + s('tk-p', 'gap') + ': ' + s('tk-n', al.gap + 'px') + ';',
        '  ' + s('tk-p', 'padding') + ': ' + s('tk-n', al.pad + 'px') + ';',
        '  ' + s('tk-p', 'align-items') + ': ' + s('tk-v', ALIGN_CSS[al.align]) + ';',
        '}'
      ].join('\n');
    }
    const isRow = al.dir === 'row';
    const lines = [
      s('tk-k', isRow ? 'Row' : 'Column') + '(',
      '    modifier = Modifier.' + s('tk-p', 'padding') + '(' + s('tk-n', al.pad + '.dp') + '),',
      '    ' + (isRow ? 'horizontalArrangement' : 'verticalArrangement') + ' = Arrangement.' + s('tk-p', 'spacedBy') + '(' + s('tk-n', al.gap + '.dp') + '),',
      '    ' + (isRow ? 'verticalAlignment = ' + ALIGN_ROW[al.align] : 'horizontalAlignment = ' + ALIGN_COL[al.align]),
      ') {',
      '    ' + s('tk-k', 'AssistChip') + '(onClick = { }, label = { Text(' + s('tk-v', '"BBDD"') + ') })',
      '    ' + s('tk-k', 'Text') + '(' + s('tk-v', '"Entregar práctica"') + ')'
    ];
    for (let i = 1; i <= al.extra; i++) lines.push('    ' + s('tk-k', 'Text') + '(' + s('tk-v', `"Elemento ${i}"`) + ')');
    lines.push('    ' + s('tk-k', 'Button') + '(onClick = { }) { Text(' + s('tk-v', JSON.stringify(al.label)) + ') }');
    lines.push('}');
    return lines.join('\n');
  }
  function renderAL() {
    const f = $('#alFrame');
    f.classList.toggle('is-row', al.dir === 'row');
    f.classList.toggle('is-column', al.dir === 'column');
    f.style.flexDirection = al.dir;
    f.style.alignItems = ALIGN_CSS[al.align];
    f.style.setProperty('--gap', al.gap + 'px');
    f.style.setProperty('--pad', al.pad + 'px');
    $('#alBtn').textContent = al.label || ' ';
    // Sincroniza los elementos extra (se insertan antes del botón)
    const extras = $$('.al-item--extra', f);
    for (let i = extras.length; i < al.extra; i++) {
      const el = document.createElement('span');
      el.className = 'al-item al-item--extra';
      el.textContent = 'Elemento ' + (i + 1);
      f.insertBefore(el, $('#alBtn'));
    }
    extras.slice(al.extra).forEach((el) => el.remove());
    $('#alGapOut').textContent = al.gap;
    $('#alPadOut').textContent = al.pad;
    $$('.al-demo [data-dir]').forEach((b) => { const on = b.dataset.dir === al.dir; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); });
    $$('.al-demo [data-align]').forEach((b) => { const on = b.dataset.align === al.align; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); });
    $$('.code-tab').forEach((b) => { const on = b.dataset.lang === al.lang; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    $('#alRemove').disabled = al.extra === 0;
    $('#alAdd').disabled = al.extra >= 4;
    $('#alCode').innerHTML = alCode();
    state.al = al; save();
  }
  $('#alGap').value = al.gap;
  $('#alPad').value = al.pad;
  $('#alLabel').value = al.label;
  $$('.al-demo [data-dir]').forEach((b) => b.addEventListener('click', () => { al.dir = b.dataset.dir; renderAL(); }));
  $$('.al-demo [data-align]').forEach((b) => b.addEventListener('click', () => { al.align = b.dataset.align; renderAL(); }));
  $('#alGap').addEventListener('input', (e) => { al.gap = Number(e.target.value); renderAL(); });
  $('#alPad').addEventListener('input', (e) => { al.pad = Number(e.target.value); renderAL(); });
  $('#alLabel').addEventListener('input', (e) => { al.label = e.target.value; renderAL(); });
  $('#alAdd').addEventListener('click', () => { al.extra = Math.min(4, al.extra + 1); renderAL(); });
  $('#alRemove').addEventListener('click', () => { al.extra = Math.max(0, al.extra - 1); renderAL(); });
  $$('.code-tab').forEach((b) => b.addEventListener('click', () => { al.lang = b.dataset.lang; renderAL(); }));
  renderAL();

  /* 6.9 Fidelidad: wireframe / alta fidelidad / prototipo ---------------- */
  const FIDELITY = {
    wire: {
      title: 'Wireframe', level: 1, color: '#A3A3B3',
      text: 'Esquema de baja fidelidad: solo estructura y jerarquía, sin colores ni imágenes reales. Sirve para decidir qué va en cada pantalla y en qué orden.',
      facts: [['Objetivo', 'Estructura y contenido'], ['Cuándo', 'Al principio, con las ideas abiertas'], ['Coste de cambiar', 'Muy bajo']]
    },
    hifi: {
      title: 'Diseño de alta fidelidad', level: 2, color: '#A259FF',
      text: 'Aspecto final: colores, tipografía, imágenes, iconos y espaciados reales. Es la referencia visual que usará el equipo de desarrollo.',
      facts: [['Objetivo', 'Aspecto visual definitivo'], ['Cuándo', 'Con la estructura ya validada'], ['Coste de cambiar', 'Medio']]
    },
    proto: {
      title: 'Prototipo interactivo', level: 3, color: '#0ACF83',
      text: 'El diseño de alta fidelidad con interacciones: las zonas marcadas en azul llevan a otras pantallas. Permite probar el flujo con usuarios sin programar nada.',
      facts: [['Objetivo', 'Probar navegación y experiencia'], ['Cuándo', 'Antes de desarrollar'], ['Coste de cambiar', 'Mucho menor que en código']]
    }
  };
  function setFidelity(key) {
    const f = FIDELITY[key];
    const mock = $('#fidMock');
    mock.classList.toggle('is-wire', key === 'wire');
    mock.classList.toggle('is-proto', key === 'proto');
    $('.fid').classList.toggle('is-proto', key === 'proto');
    $$('[data-fid]').forEach((b) => { const on = b.dataset.fid === key; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    $('#fidDesc').innerHTML = `
      <div class="fid-meter" style="--c:${f.color}" aria-label="Nivel de fidelidad ${f.level} de 3">${[1, 2, 3].map((i) => `<i class="${i <= f.level ? 'on' : ''}"></i>`).join('')}</div>
      <h3>${esc(f.title)}</h3>
      <p>${esc(f.text)}</p>
      <dl class="fid-facts">${f.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  }
  $$('[data-fid]').forEach((b) => b.addEventListener('click', () => setFidelity(b.dataset.fid)));
  setFidelity('wire');

  /* 6.10 Prototipo navegable --------------------------------------------- */
  const Proto = (() => {
    const phone = $('#protoPhone');
    if (!phone) return null;
    const INTERACTIONS = {
      login: [['Desencadenante', 'On click · «Entrar»'], ['Acción', 'Navigate to → Panel'], ['Animación', 'Slide in · 300 ms']],
      panel: [['Desencadenante', 'On click · tarea'], ['Acción', 'Navigate to → Detalle'], ['Animación', 'Slide in · 300 ms']],
      detail: [['Desencadenante', 'On click · «Volver»'], ['Acción', 'Back'], ['Animación', 'Animación inversa']]
    };
    let stack = ['login'];
    let done = false;

    function render() {
      const cur = stack[stack.length - 1];
      $$('.proto-screen', phone).forEach((s) => {
        const name = s.dataset.screen;
        const active = name === cur;
        s.classList.toggle('is-active', active);
        s.classList.toggle('is-left', !active && stack.includes(name));
        s.inert = !active;
      });
      $$('.flow-node').forEach((n) => n.classList.toggle('is-active', n.dataset.gotoScreen === cur));
      $('#protoInteraction').innerHTML = INTERACTIONS[cur].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
      const btn = $('#protoComplete');
      btn.classList.toggle('is-done', done);
      btn.textContent = done ? '✓ Completada · deshacer' : 'Marcar como completada';
      const task = $('[data-screen="panel"] .ps-task[data-nav]', phone);
      if (task) task.classList.toggle('is-done', done);
    }
    function navigate(target) {
      if (target === 'back') { if (stack.length > 1) stack.pop(); }
      else stack.push(target);
      render();
    }
    phone.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { navigate(nav.dataset.nav); return; }
      if (e.target.closest('#protoComplete')) { done = !done; render(); return; }
      // Como en Figma: al pulsar fuera de una zona interactiva, parpadean
      phone.classList.remove('flash-hotspots'); void phone.offsetWidth; phone.classList.add('flash-hotspots');
      setTimeout(() => phone.classList.remove('flash-hotspots'), 1000);
    });
    $$('.flow-node').forEach((n) => n.addEventListener('click', () => {
      const t = n.dataset.gotoScreen;
      stack = t === 'login' ? ['login'] : t === 'panel' ? ['login', 'panel'] : ['login', 'panel', 'detail'];
      render();
    }));
    $('#protoHotspots').addEventListener('click', (e) => {
      const on = !phone.classList.contains('show-hotspots');
      phone.classList.toggle('show-hotspots', on);
      const b = e.currentTarget;
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'Ocultar zonas interactivas' : 'Ver zonas interactivas';
    });
    $('#protoRestart').addEventListener('click', () => { stack = ['login']; done = false; render(); });
    render();
    return { render };
  })();

  /* 6.11 Colaboración: comentarios e historial de versiones --------------- */
  $('#commentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#commentInput');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const card = $('.collab-comments');
    if (card.classList.contains('is-resolved')) toggleResolve();
    $('#commentList').insertAdjacentHTML('beforeend',
      `<li><span class="avatar" style="--c:var(--green)">T</span><div><b>Tú · ahora</b><p>${esc(text)}</p></div></li>`);
    input.value = '';
    const list = $('#commentList');
    list.scrollTop = list.scrollHeight;
    $('#commentPin').textContent = list.children.length;
  });
  function toggleResolve() {
    const card = $('.collab-comments');
    const resolved = card.classList.toggle('is-resolved');
    $('#commentPin').classList.toggle('is-resolved', resolved);
    $('#commentPin').textContent = resolved ? '✓' : $('#commentList').children.length;
    $('#commentResolve span').textContent = resolved ? 'Reabrir hilo' : 'Resolver hilo';
    if (resolved) toast('Hilo resuelto: el comentario deja de estar pendiente.');
  }
  $('#commentResolve').addEventListener('click', toggleResolve);

  $$('.version').forEach((v) => v.addEventListener('click', () => {
    $$('.version').forEach((x) => { const on = x === v; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); });
    $('#versionPreview').className = 'version-preview v' + v.dataset.v;
  }));

  /* 6.12 Taller práctico: DAM Planner ------------------------------------ */
  const PHASES = {
    prep: { name: 'Preparación', color: '#F24E1E' },
    login: { name: 'Pantalla 1 · Inicio de sesión', color: '#A259FF' },
    panel: { name: 'Pantalla 2 · Panel', color: '#1ABCFE' },
    detail: { name: 'Pantalla 3 · Detalle', color: '#0ACF83' },
    proto: { name: 'Prototipo', color: '#FF7262' }
  };
  const k = (key) => `<kbd>${key}</kbd>`;
  const WS_STEPS = [
    { phase: 'prep', title: 'Crear el archivo', screen: null, hl: [],
      items: ['Entra en <b>figma.com</b> e inicia sesión (o crea una cuenta).', 'Crea un <b>nuevo archivo de diseño</b> desde la pantalla principal.', 'Renombra el archivo como <b>DAM Planner</b>.'],
      tip: 'Estudiantes y docentes pueden solicitar el plan educativo de Figma.' },
    { phase: 'prep', title: 'Crear el primer frame', screen: 'login', hl: [],
      items: [`Pulsa ${k('F')} para activar la herramienta Frame.`, 'En el panel derecho elige un tamaño de móvil predefinido.', 'Haz doble clic en la capa y renómbrala <b>01 · Login</b>.'],
      tip: 'Nombrar bien los frames ayuda a encontrarlos y a conectarlos después en el prototipo.' },
    { phase: 'login', title: 'Textos de bienvenida', screen: 'login', hl: ['k-title', 'k-sub'],
      items: [`Pulsa ${k('T')}, haz clic en el frame y escribe <b>DAM Planner</b>.`, 'Añade el subtítulo «Organiza tus tareas del ciclo».', 'Ajusta tamaño y peso en el panel derecho (por ejemplo, 28 y 14 px).'],
      tip: 'Usa como máximo dos tipografías: la jerarquía se consigue con tamaño y peso.' },
    { phase: 'login', title: 'Campos de correo y contraseña', screen: 'login', hl: ['k-input'],
      items: [`Pulsa ${k('R')} y dibuja un rectángulo de unos 48 px de alto.`, 'Dale un radio de esquina de 8 y un borde (stroke) gris claro.', `Añade el texto «Correo» dentro y duplica el campo con ${k('Ctrl')}+${k('D')}.`],
      tip: '48 px de alto hace que el campo sea cómodo de pulsar con el dedo.' },
    { phase: 'login', title: 'Botón con Auto Layout y componente', screen: 'login', hl: ['k-btn'],
      items: ['Escribe el texto «Entrar» y selecciónalo.', `Pulsa ${k('Shift')}+${k('A')} para envolverlo en Auto Layout. Dale relleno naranja y padding.`, `Con el botón seleccionado, pulsa ${k('Ctrl')}+${k('Alt')}+${k('K')} (Mac: ${k('⌘')}+${k('⌥')}+${k('K')}) para crear el componente <b>Botón</b>.`],
      tip: 'A partir de ahora copia el botón para crear instancias: si cambias el principal, cambian todas.' },
    { phase: 'panel', title: 'Duplicar el frame', screen: 'panel', hl: ['k-title'],
      items: [`Selecciona el frame 01 y pulsa ${k('Ctrl')}+${k('D')}.`, 'Renómbralo <b>02 · Panel</b> y borra lo que no necesites.', 'Escribe el saludo «Hola, Marta» en la parte superior.'],
      tip: 'Duplicar mantiene márgenes y estilos: ganas coherencia sin esfuerzo.' },
    { phase: 'panel', title: 'Tarjetas de asignaturas', screen: 'panel', hl: ['k-cards'],
      items: ['Crea una tarjeta: rectángulo + texto «PROG» + texto «3 tareas».', `Selecciónalo todo y pulsa ${k('Shift')}+${k('A')} para aplicar Auto Layout vertical.`, 'Duplica la tarjeta para BBDD y DIGI, selecciona las tres y aplica Auto Layout horizontal con espaciado 8.'],
      tip: 'Auto Layout dentro de Auto Layout: así se construyen las interfaces reales.' },
    { phase: 'panel', title: 'Lista de tareas con componentes', screen: 'panel', hl: ['k-task'],
      items: ['Diseña una fila de tarea: punto de color + título + fecha, con Auto Layout horizontal.', 'Conviértela en el componente <b>Tarea</b>.', 'Crea tres instancias y cambia sus textos (overrides).'],
      tip: 'Si cambias el tamaño de letra en el componente, se actualizan las tres filas.' },
    { phase: 'detail', title: 'Pantalla de detalle', screen: 'detail', hl: ['k-back', 'k-title', 'k-meta', 'k-desc'],
      items: ['Duplica un frame y renómbralo <b>03 · Detalle</b>.', 'Añade: «Volver», título de la tarea, asignatura, fecha de entrega y descripción.', 'Coloca una instancia de <b>Botón</b> con el texto «Marcar como completada».'],
      tip: 'Reutilizar el componente Botón garantiza que todos los botones se vean igual.' },
    { phase: 'detail', title: 'Colores reutilizables', screen: 'detail', hl: ['k-btn'],
      items: ['Selecciona el botón y, en la sección de relleno (Fill), guarda el naranja como estilo o variable de color.', 'Llámalo, por ejemplo, <b>color/primario</b>.', 'Aplícalo al resto de elementos que usen ese color y revisa el contraste del texto.'],
      tip: 'Si cambias el estilo, el color cambia en todo el archivo. Es la misma idea que una variable CSS.' },
    { phase: 'proto', title: 'Conectar las pantallas', screen: null, hl: [], links: true,
      items: ['Abre la pestaña <b>Prototype</b> en el panel derecho.', 'Selecciona «Entrar» y arrastra el círculo azul hasta el frame <b>02 · Panel</b>.', 'Configura <b>On click</b> → <b>Navigate to</b> y elige una animación (por ejemplo, Smart animate).', 'Repite: tarea → <b>03 · Detalle</b>; «Volver» → acción <b>Back</b>.'],
      tip: 'Desencadenante + acción + animación: así se define cualquier interacción.' },
    { phase: 'proto', title: 'Presentar y compartir', screen: null, hl: [], links: true,
      items: ['Pulsa el botón <b>Present</b> (▶) de la parte superior derecha para probar el prototipo.', 'Pulsa <b>Share</b> para invitar a tus compañeros con permiso de ver o editar.', `Deja un comentario con ${k('C')} en algún punto del diseño.`],
      tip: 'Los prototipos también se pueden ver en el móvil con la app de Figma.' }
  ];

  const Workshop = (() => {
    const list = $('#wsList');
    if (!list) return null;
    const total = WS_STEPS.length;
    state.ws = (state.ws || []).filter((i) => i >= 0 && i < total);
    let cur = clamp(state.wsCurrent || 0, 0, total - 1);

    function renderList() {
      let html = '';
      let lastPhase = null;
      WS_STEPS.forEach((s, i) => {
        if (s.phase !== lastPhase) {
          if (lastPhase) html += '</div>';
          const p = PHASES[s.phase];
          html += `<div class="ws-phase" style="--c:${p.color}"><p class="ws-phase__title">${esc(p.name)}</p>`;
          lastPhase = s.phase;
        }
        const done = state.ws.includes(i);
        html += `<div class="ws-step${done ? ' is-done' : ''}${i === cur ? ' is-current' : ''}">
          <button type="button" class="ws-step__check" role="checkbox" aria-checked="${done}" data-ws-check="${i}" aria-label="Marcar paso ${i + 1} como completado"><i>${icon('i-check')}</i></button>
          <button type="button" class="ws-step__label" data-ws-open="${i}" aria-current="${i === cur ? 'step' : 'false'}"><small>${pad2(i + 1)}</small><span>${esc(s.title)}</span></button>
        </div>`;
      });
      html += '</div>';
      list.innerHTML = html;
    }

    function renderDetail() {
      const s = WS_STEPS[cur];
      const p = PHASES[s.phase];
      const d = $('#wsDetail');
      d.style.setProperty('--c', p.color);
      d.innerHTML = `
        <p class="wsd-num">PASO ${pad2(cur + 1)} DE ${total} · ${esc(p.name.toUpperCase())}</p>
        <h3 class="wsd-title">${esc(s.title)}</h3>
        <ol class="wsd-list">${s.items.map((x) => `<li>${x}</li>`).join('')}</ol>
        <p class="wsd-tip">${icon('i-sparkle')}<span>${esc(s.tip)}</span></p>`;
      d.classList.remove('is-new'); void d.offsetWidth; d.classList.add('is-new');

      // Vista previa: pantalla enfocada y elementos resaltados
      const prev = $('#wsPreview');
      prev.classList.toggle('show-links', Boolean(s.links));
      $$('.wsp', prev).forEach((w) => {
        w.classList.toggle('is-focus', w.dataset.screen === s.screen);
        $$('i', w).forEach((el) => el.classList.toggle('is-hl', w.dataset.screen === s.screen && s.hl.some((c) => el.classList.contains(c))));
      });
      const doneNow = state.ws.includes(cur);
      $('#wsDone span').textContent = doneNow ? (cur < total - 1 ? 'Siguiente paso' : 'Paso completado') : 'Marcar hecho y siguiente';
    }

    function renderProgress() {
      const n = state.ws.length;
      const pct = Math.round((n / total) * 100);
      const ring = $('#wsRing');
      ring.style.setProperty('--p', pct);
      ring.setAttribute('aria-label', `${n} de ${total} pasos completados`);
      $('#wsRingText').textContent = `${n}/${total}`;
    }

    function render() { renderList(); renderDetail(); renderProgress(); state.wsCurrent = cur; save(); }

    function toggleDone(i) {
      if (state.ws.includes(i)) state.ws = state.ws.filter((x) => x !== i);
      else state.ws.push(i);
      if (state.ws.length === total) toast('¡Taller completado! DAM Planner está listo para presentarse.');
    }

    list.addEventListener('click', (e) => {
      const c = e.target.closest('[data-ws-check]');
      if (c) { toggleDone(Number(c.dataset.wsCheck)); render(); return; }
      const o = e.target.closest('[data-ws-open]');
      if (o) { cur = Number(o.dataset.wsOpen); render(); }
    });
    $('#wsDone').addEventListener('click', () => {
      if (!state.ws.includes(cur)) toggleDone(cur);
      if (cur < total - 1) cur++;
      render();
    });
    $('#wsReset').addEventListener('click', () => { state.ws = []; cur = 0; render(); toast('Pasos del taller reiniciados.'); });
    render();
    return { render };
  })();

  /* 6.13 Cuestionario ---------------------------------------------------- */
  const QUIZ = [
    { q: '¿Qué es Figma principalmente?',
      o: ['Un lenguaje de programación para apps móviles', 'Una herramienta colaborativa de diseño de interfaces y prototipado', 'Un sistema gestor de bases de datos', 'Un entorno de desarrollo para compilar Java'],
      a: 1, e: 'Figma es una herramienta de diseño de interfaces que funciona en el navegador y permite diseñar, prototipar y colaborar en tiempo real.' },
    { q: '¿Cuál de estas frases describe mejor la UX (experiencia de usuario)?',
      o: ['Los colores y la tipografía de la aplicación', 'El logotipo de la empresa', 'Cómo vive la persona el uso del producto: facilidad, eficiencia y satisfacción', 'El código fuente de la interfaz'],
      a: 2, e: 'La UX es la experiencia global al usar el producto. Colores y tipografía forman parte de la UI, la capa visual.' },
    { q: 'Si modificas el componente principal de un botón, ¿qué ocurre con sus instancias?',
      o: ['Nada, solo cambia el principal', 'Se actualizan, manteniendo los overrides que tengan', 'Se eliminan automáticamente', 'Hay que copiar el cambio a mano en cada una'],
      a: 1, e: 'Las instancias heredan los cambios del componente principal. Los cambios locales (overrides), como un texto distinto, se conservan.' },
    { q: '¿A qué tecnología se parece más Auto Layout?',
      o: ['A un JOIN de SQL', 'A un merge de Git', 'A una variable global en Java', 'A Flexbox en CSS'],
      a: 3, e: 'Auto Layout organiza elementos en fila o columna con espaciado y relleno, igual que display: flex en CSS o Row/Column en Jetpack Compose.' },
    { q: '¿Qué fase muestra solo la estructura de la pantalla, sin colores ni imágenes reales?',
      o: ['Wireframe', 'Diseño de alta fidelidad', 'Prototipo interactivo', 'Dev Mode'],
      a: 0, e: 'El wireframe es un esquema de baja fidelidad para decidir estructura y jerarquía antes de trabajar el aspecto visual.' },
    { q: '¿Qué afirmación sobre Figma y el desarrollo es correcta?',
      o: ['Convierte automáticamente cualquier diseño en una app funcional', 'Sustituye a Android Studio y a Visual Studio Code', 'Facilita la comunicación con medidas, estilos y código de referencia, pero la lógica la programa el equipo', 'Solo permite exportar los diseños en PDF'],
      a: 2, e: 'Figma ayuda al handoff (inspección, recursos, fragmentos de código de referencia), pero no genera por sí solo una aplicación funcional: la lógica, los datos y las pruebas se programan.' },
    { q: '¿Cuál es una limitación real de usar Figma?',
      o: ['No permite trabajar en equipo', 'Depende de la conexión y de un servicio en la nube de terceros, lo que afecta a la privacidad', 'Solo funciona en macOS', 'No permite crear prototipos'],
      a: 1, e: 'Al ser una plataforma en la nube, depende de Internet y de un proveedor externo; hay que cuidar qué datos se suben y con quién se comparten.' },
    { q: 'En la pestaña Prototype, ¿qué define una interacción?',
      o: ['Fuente, tamaño y color', 'Capa, grupo y máscara', 'Usuario, contraseña y plan', 'Desencadenante, acción y animación'],
      a: 3, e: 'Por ejemplo: On click (desencadenante) → Navigate to «Panel» (acción) → Smart animate (animación).' }
  ];
  const LETTERS = ['A', 'B', 'C', 'D'];

  function quizScore() { return QUIZ.reduce((s, q, i) => s + (state.quiz.answers[i] === q.a ? 1 : 0), 0); }

  function renderQuiz(focus) {
    const box = $('#quiz');
    const qs = state.quiz;
    if (!Array.isArray(qs.answers)) qs.answers = [];
    qs.index = clamp(qs.index || 0, 0, QUIZ.length);

    if (qs.index >= QUIZ.length) {
      const score = quizScore();
      const pct = Math.round((score / QUIZ.length) * 100);
      const msg = score === QUIZ.length ? '¡Perfecto! Estás listo para diseñar tu primera app en Figma.'
        : score >= 6 ? '¡Muy bien! Dominas los conceptos principales.'
        : score >= 4 ? 'Buen trabajo. Repasa las preguntas en rojo para afianzar conceptos.'
        : 'Repasemos juntos los capítulos: seguro que a la segunda sale mejor.';
      box.innerHTML = `<div class="q-card q-result">
        <div class="ring" style="--p:${pct}" role="img" aria-label="${score} de ${QUIZ.length} respuestas correctas"><span>${score}/${QUIZ.length}</span></div>
        <h3 tabindex="-1" id="quizResultTitle">${icon('i-trophy')} Resultado: ${pct}%</h3>
        <p>${esc(msg)}</p>
        <div class="q-review" aria-label="Resumen por pregunta">${QUIZ.map((q, i) => `<span class="${qs.answers[i] === q.a ? 'ok' : 'ko'}" title="Pregunta ${i + 1}">${i + 1}</span>`).join('')}</div>
        <button type="button" class="btn btn--primary" id="quizRestart">${icon('i-reset')}Reiniciar cuestionario</button>
      </div>`;
      $('#quizRestart').addEventListener('click', () => { state.quiz = { index: 0, answers: [] }; save(); renderQuiz(true); });
      if (focus) $('#quizResultTitle').focus();
      return;
    }

    const i = qs.index;
    const q = QUIZ[i];
    const ans = qs.answers[i];
    const answered = ans !== undefined && ans !== null;
    const score = quizScore();
    box.innerHTML = `<div class="q-card">
      <div class="q-top">
        <span class="q-count">Pregunta ${i + 1} de ${QUIZ.length}</span>
        <div class="q-bar" aria-hidden="true"><i style="width:${((i + (answered ? 1 : 0)) / QUIZ.length) * 100}%"></i></div>
        <span class="q-score">${score} ${score === 1 ? 'acierto' : 'aciertos'}</span>
      </div>
      <h3 class="q-question" id="quizQ">${esc(q.q)}</h3>
      <div class="q-options" role="group" aria-labelledby="quizQ">
        ${q.o.map((opt, k2) => {
          let cls = '';
          if (answered) {
            if (k2 === q.a) cls = 'is-correct';
            else if (k2 === ans) cls = 'is-wrong';
            else cls = 'is-dim';
          }
          return `<button type="button" class="q-opt ${cls}" data-opt="${k2}" ${answered ? 'disabled' : ''}><span class="q-opt__key">${LETTERS[k2]}</span><span>${esc(opt)}</span></button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="q-explain ${ans === q.a ? 'ok' : 'ko'}" role="status">${icon(ans === q.a ? 'i-check' : 'i-x')}
        <div><b>${ans === q.a ? '¡Correcto!' : 'No es correcto. La respuesta es la ' + LETTERS[q.a] + '.'}</b>${esc(q.e)}</div></div>
        <div class="q-actions"><button type="button" class="btn btn--primary" id="quizNext">${i === QUIZ.length - 1 ? 'Ver resultado' : 'Siguiente pregunta'}${icon('i-right')}</button></div>` : ''}
    </div>`;
    $$('[data-opt]', box).forEach((b) => b.addEventListener('click', () => {
      qs.answers[i] = Number(b.dataset.opt);
      save();
      renderQuiz(false);
      const n = $('#quizNext'); if (n) n.focus();
    }));
    const nextBtn = $('#quizNext');
    if (nextBtn) nextBtn.addEventListener('click', () => { qs.index = i + 1; save(); renderQuiz(true); });
    if (focus && !answered) { const f = $('[data-opt]', box); if (f) f.focus({ preventScroll: true }); }
  }
  renderQuiz(false);

  /* 7. ARRANQUE ========================================================== */
  buildChapterNav();
  setInterval(updateTimer, 1000);
  updateTimer();

  const fromHash = SLIDES.findIndex((s) => '#' + s.id === window.location.hash);
  go(fromHash >= 0 ? fromHash : clamp(state.slide || 0, 0, N - 1));
  if (state.presenterOpen) setPresenter(true);

  // Expone una pequeña API para depuración desde la consola
  window.FigmaLab = { go, next, prev, state };
})();
