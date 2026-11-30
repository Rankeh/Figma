/* ==========================================================================
   FIGMA LAB STUDIO · Actividades educativas
   --------------------------------------------------------------------------
   Mismas actividades que la versión clásica (js/app.js de la raíz), sin la
   navegación por diapositivas: en Studio la navegación es la cámara del
   lienzo (studio.js). Se exponen en window.FL para el resto de módulos.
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
  // Cada versión de la web guarda su progreso por separado
  const STORAGE_KEY = window.FL_STORAGE_KEY || 'figmaLab.studio.v1';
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
    quiz: { index: 0, answers: [] },
    frame: 0, mode: 'editor', perf: false, wheel: 'auto', introSeen: false, pins: [], ux: null, logoExplode: 0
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
      content: ['Contenido del texto', 'Escribe aquí y el texto se actualiza en el lienzo al momento.'],
      undo: ['Deshacer (Ctrl+Z)', 'Vuelve al estado anterior. Figma guarda cada cambio, así que equivocarse no da miedo.'],
      redo: ['Rehacer (Ctrl+Shift+Z)', 'Recupera el cambio que acabas de deshacer.'],
      order: ['Organizar capas', 'Las capas que están más arriba en la lista se dibujan por encima. Cambiar el orden cambia qué tapa a qué.'],
      resize: ['Redimensionar', 'Arrastra los tiradores de las esquinas para cambiar el tamaño. Con Mayús se mantiene la proporción.']
    };

    /* Recupera el documento guardado si es válido */
    let doc = (state.sim && state.sim.frame && Array.isArray(state.sim.items)) ? clone(state.sim) : clone(DEFAULT_DOC);
    let selected = null;
    let tool = 'move';
    let scale = 1;
    let drag = null;

    const find = (id) => doc.items.find((it) => it.id === id);
    const isCreate = (t) => ['rect', 'ellipse', 'text', 'image'].includes(t);
    const persist = () => { state.sim = doc; save(); record(); };

    /* Historial para deshacer / rehacer: instantáneas del documento.
       Los cambios continuos (deslizadores, escribir) se agrupan en uno solo. */
    const history = [JSON.stringify(doc)];
    let hIndex = 0;
    let recordTimer = null;
    function commit() {
      clearTimeout(recordTimer); recordTimer = null;
      const snap = JSON.stringify(doc);
      if (snap === history[hIndex]) return;
      history.splice(hIndex + 1);
      history.push(snap);
      if (history.length > 80) history.shift();
      hIndex = history.length - 1;
      updateHistoryButtons();
    }
    function record() { clearTimeout(recordTimer); recordTimer = setTimeout(commit, 350); }
    function updateHistoryButtons() {
      const u = $('#simUndo'), r = $('#simRedo');
      if (u) u.disabled = hIndex <= 0 && !recordTimer;
      if (r) r.disabled = hIndex >= history.length - 1;
    }
    function restore(i) {
      hIndex = i;
      doc = JSON.parse(history[hIndex]);
      if (selected && selected !== 'frame' && !find(selected)) selected = null;
      state.sim = doc; save();
      renderAll(); updateHistoryButtons();
    }
    function undo() {
      if (recordTimer) commit();
      if (hIndex > 0) { restore(hIndex - 1); info('undo'); } else toast('No hay nada que deshacer.');
    }
    function redo() {
      if (hIndex < history.length - 1) { restore(hIndex + 1); info('redo'); } else toast('No hay nada que rehacer.');
    }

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
          <div class="sim-order" data-group="order">
            <button type="button" data-order="front" title="Traer al frente">${icon('i-up')}${icon('i-up')}</button>
            <button type="button" data-order="up" title="Subir una capa">${icon('i-up')}</button>
            <button type="button" data-order="down" title="Bajar una capa" class="flip">${icon('i-up')}</button>
            <button type="button" data-order="back" title="Enviar al fondo" class="flip">${icon('i-up')}${icon('i-up')}</button>
          </div>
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
      persist(); commit();
      info(type, 'Creado: «' + it.name + '». Ahora puedes editarlo a la derecha o arrastrarlo.');
      if (type === 'text') { const ta = $('textarea[data-prop="text"]', propsEl); if (ta) { ta.focus(); ta.select(); } }
    }

    function reorder(where) {
      const i = doc.items.findIndex((x) => x.id === selected);
      if (i < 0) return;
      const [it] = doc.items.splice(i, 1);
      const n = doc.items.length;
      const to = where === 'front' ? n : where === 'back' ? 0 : where === 'up' ? Math.min(n, i + 1) : Math.max(0, i - 1);
      doc.items.splice(to, 0, it);
      renderAll(); persist(); commit(); info('order');
    }
    function duplicate() {
      const it = find(selected);
      if (!it) return;
      counter++;
      const copy = Object.assign(clone(it), { id: 'n' + counter, name: it.name + ' (copia)', x: it.x + 16, y: it.y + 16 });
      doc.items.push(copy);
      select(copy.id); persist(); commit();
    }

    function deleteSelected() {
      if (!selected || selected === 'frame') { toast('Selecciona un elemento (no el frame) para eliminarlo.'); return; }
      const it = find(selected);
      doc.items = doc.items.filter((i) => i.id !== selected);
      select(null);
      persist(); commit();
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
    // Escala real en pantalla (incluye el zoom de la cámara del lienzo de Studio)
    const screenScale = () => frameEl.getBoundingClientRect().width / doc.frame.w || 1;
    frameEl.addEventListener('pointerdown', (e) => {
      const r = frameEl.getBoundingClientRect();
      const k = screenScale();
      const px = (e.clientX - r.left) / k;
      const py = (e.clientY - r.top) / k;
      root.focus({ preventScroll: true });
      if (isCreate(tool)) { e.preventDefault(); createAt(tool, px, py); return; }
      const handle = e.target.closest('.sh');
      if (handle && selected && selected !== 'frame') {
        const it = find(selected);
        const corner = ['tl', 'tr', 'bl', 'br'].find((c) => handle.classList.contains(c));
        drag = { id: it.id, resize: corner, startX: px, startY: py, ox: it.x, oy: it.y, ow: it.w, oh: it.h, moved: false };
        try { frameEl.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        info('resize');
        e.preventDefault();
        return;
      }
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
      const k = screenScale();
      const px = (e.clientX - r.left) / k;
      const py = (e.clientY - r.top) / k;
      const it = find(drag.id);
      if (!it) return;
      drag.moved = true;
      if (drag.resize) {
        const dx = px - drag.startX, dy = py - drag.startY;
        const left = drag.resize.includes('l'), top = drag.resize.includes('t');
        let w = Math.max(8, drag.ow + (left ? -dx : dx));
        let h = Math.max(8, drag.oh + (top ? -dy : dy));
        if (e.shiftKey) { const ratio = drag.ow / drag.oh; if (w / h > ratio) h = w / ratio; else w = h * ratio; }
        it.w = Math.round(w); it.h = Math.round(h);
        it.x = Math.round(left ? drag.ox + drag.ow - it.w : drag.ox);
        it.y = Math.round(top ? drag.oy + drag.oh - it.h : drag.oy);
        renderCanvas();
        ['x', 'y', 'w', 'h'].forEach((p) => { const inp = $(`input[data-prop="${p}"]`, propsEl); if (inp) inp.value = it[p]; });
        return;
      }
      it.x = Math.round(drag.ox + px - drag.startX);
      it.y = Math.round(drag.oy + py - drag.startY);
      const el = frameEl.querySelector(`[data-id="${drag.id}"]`);
      if (el) { el.style.left = it.x + 'px'; el.style.top = it.y + 'px'; }
      const ix = $('input[data-prop="x"]', propsEl); if (ix) ix.value = it.x;
      const iy = $('input[data-prop="y"]', propsEl); if (iy) iy.value = it.y;
    });
    const endDrag = () => { if (drag && drag.moved) { persist(); commit(); } drag = null; };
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
      doc = clone(DEFAULT_DOC); counter = 6; setTool('move'); select(null); persist(); commit();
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
      const o = e.target.closest('[data-order]');
      if (o) reorder(o.dataset.order);
    });
    propsEl.addEventListener('change', () => commit());

    // Deshacer / rehacer y atajos del editor (solo con el foco dentro del editor)
    root.tabIndex = 0;
    const undoBtn = $('#simUndo'), redoBtn = $('#simRedo');
    if (undoBtn) undoBtn.addEventListener('click', undo);
    if (redoBtn) redoBtn.addEventListener('click', redo);
    root.addEventListener('keydown', (e) => {
      const t = e.target;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') { if (typing && t.tagName === 'TEXTAREA') return; e.preventDefault(); e.stopPropagation(); e.shiftKey ? redo() : undo(); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); e.stopPropagation(); redo(); return; }
      if (typing) return;
      if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); e.stopPropagation(); duplicate(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); deleteSelected(); return; }
      const keys = { v: 'move', r: 'rect', o: 'ellipse', t: 'text' };
      if (!mod && keys[e.key.toLowerCase()]) { e.stopPropagation(); setTool(keys[e.key.toLowerCase()]); info(keys[e.key.toLowerCase()]); }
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
    updateHistoryButtons();
    return { fit, deleteSelected, undo, redo, setTool: (t) => { setTool(t); info(t); }, focus: () => root.focus({ preventScroll: true }) };
  })();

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
  const AL_DEFAULT = { dir: 'row', gap: 16, pad: 20, align: 'center', label: 'Ver tarea', extra: 0, lang: 'css', size: 'hug', item: 100 };
  const AL_WIDTH = { hug: 'fit-content', fixed: '560px', fill: '100%' };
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
        '  ' + s('tk-p', 'width') + ': ' + s('tk-v', AL_WIDTH[al.size]) + ';',
        '}'
      ].concat(al.size === 'fill' ? ['', s('tk-k', '.tarjeta .btn') + ' { ' + s('tk-p', 'flex') + ': ' + s('tk-n', '1') + '; }'] : []).join('\n');
    }
    const isRow = al.dir === 'row';
    const lines = [
      s('tk-k', isRow ? 'Row' : 'Column') + '(',
      '    modifier = Modifier.' + (al.size === 'fill' ? s('tk-p', 'fillMaxWidth') + '()' : al.size === 'fixed' ? s('tk-p', 'width') + '(' + s('tk-n', '560.dp') + ')' : s('tk-p', 'wrapContentWidth') + '()') + '.' + s('tk-p', 'padding') + '(' + s('tk-n', al.pad + '.dp') + '),',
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
    f.style.width = AL_WIDTH[al.size];
    f.style.setProperty('--al-scale', al.item / 100);
    f.classList.toggle('is-fill', al.size === 'fill');
    const io = $('#alItemOut'); if (io) io.textContent = al.item + ' %';
    $$('.al-demo [data-alsize]').forEach((b) => { const on = b.dataset.alsize === al.size; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); });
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
  if ($('#alItem')) {
    $('#alItem').value = al.item;
    $('#alItem').addEventListener('input', (e) => { al.item = Number(e.target.value); renderAL(); });
  }
  $$('.al-demo [data-alsize]').forEach((b) => b.addEventListener('click', () => { al.size = b.dataset.alsize; renderAL(); }));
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
      // Aviso para Studio: ilumina la conexión activa en el modo Prototype
      if (window.FL && typeof window.FL.onProto === 'function') window.FL.onProto(cur, lastLink);
    }
    let lastLink = null;
    function navigate(target) {
      const from = stack[stack.length - 1];
      if (target === 'back') { if (stack.length > 1) stack.pop(); lastLink = from + '>back'; }
      else { stack.push(target); lastLink = from + '>' + target; }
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
      lastLink = null;
      render();
    }));
    $('#protoHotspots').addEventListener('click', (e) => {
      const on = !phone.classList.contains('show-hotspots');
      phone.classList.toggle('show-hotspots', on);
      const b = e.currentTarget;
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'Ocultar zonas interactivas' : 'Ver zonas interactivas';
    });
    $('#protoRestart').addEventListener('click', () => { stack = ['login']; done = false; lastLink = null; render(); });
    render();
    return { render, navigate, current: () => stack[stack.length - 1], reset: () => { stack = ['login']; done = false; lastLink = null; render(); } };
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
        <button type="button" class="btn btn--ghost btn--sm q-reset" id="quizReset" title="Borrar las respuestas y volver a la primera pregunta">${icon('i-reset')}Reiniciar</button>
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
    // Reiniciar en cualquier momento, sin tener que terminar el cuestionario
    $('#quizReset').addEventListener('click', () => {
      if (!qs.answers.some((a) => a !== undefined && a !== null)) return;
      state.quiz = { index: 0, answers: [] }; save(); renderQuiz(true); toast('Cuestionario reiniciado.');
    });
    const nextBtn = $('#quizNext');
    if (nextBtn) nextBtn.addEventListener('click', () => { qs.index = i + 1; save(); renderQuiz(true); });
    if (focus && !answered) { const f = $('[data-opt]', box); if (f) f.focus({ preventScroll: true }); }
  }
  renderQuiz(false);

  /* EXPORTACIÓN ============================================================ */
  window.FL = Object.assign(window.FL || {}, {
    $, $$, clamp, clone, esc, icon, pad2, state, save, toast, storage,
    TIMELINE, CLASSIFY, QUIZ, WS_STEPS,
    Sim, Proto, Workshop, renderQuiz,
    setResetting: () => { resetting = true; clearTimeout(saveTimeout); }
  });
})();
