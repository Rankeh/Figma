/* ==========================================================================
   FIGMA LAB STUDIO · Logotipo 3D (Three.js bajo demanda)
   --------------------------------------------------------------------------
   - Three.js se carga solo cuando se necesita (vendor/three.min.js).
   - El logotipo se construye con 5 piezas extruidas independientes, a partir
     de la geometría del símbolo: semicírculos + rectángulos + un círculo.
   - Bucle de render solo mientras la escena está visible y activa.
   - Resolución limitada (pixelRatio ≤ 1,5; 1 en modo rendimiento).
   - Sin WebGL: alternativa SVG con inclinación CSS 3D.
   ========================================================================== */
(function () {
  'use strict';
  const FL = window.FL;
  let loading = null;

  function webglOK() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = (window.FL_VENDOR || 'vendor/') + 'three.min.js';
      s.async = true;
      s.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error('THREE no disponible')));
      s.onerror = () => reject(new Error('No se pudo cargar Three.js'));
      document.head.appendChild(s);
    });
    return loading;
  }

  /* Geometría de las 5 piezas. Coordenadas del símbolo (38 × 57, y hacia abajo)
     convertidas a y hacia arriba y centradas en el origen. */
  function buildShapes(THREE) {
    const P = (x, y) => [x - 19, 28.5 - y];
    const r = 9.5;
    const D = Math.PI / 180;
    const shape = (fn) => { const s = new THREE.Shape(); fn(s); return s; };
    return [
      { color: 0xF24E1E, shape: shape((s) => { s.moveTo(...P(19, 0)); s.lineTo(...P(9.5, 0)); s.absarc(...P(9.5, 9.5), r, 90 * D, 270 * D, false); s.lineTo(...P(19, 19)); s.closePath(); }) },
      { color: 0xFF7262, shape: shape((s) => { s.moveTo(...P(19, 0)); s.lineTo(...P(28.5, 0)); s.absarc(...P(28.5, 9.5), r, 90 * D, -90 * D, true); s.lineTo(...P(19, 19)); s.closePath(); }) },
      { color: 0xA259FF, shape: shape((s) => { s.moveTo(...P(19, 19)); s.lineTo(...P(9.5, 19)); s.absarc(...P(9.5, 28.5), r, 90 * D, 270 * D, false); s.lineTo(...P(19, 38)); s.closePath(); }) },
      { color: 0x1ABCFE, shape: shape((s) => { const [cx, cy] = P(28.5, 28.5); s.moveTo(cx + r, cy); s.absarc(cx, cy, r, 0, Math.PI * 2, false); }) },
      { color: 0x0ACF83, shape: shape((s) => { s.moveTo(...P(19, 38)); s.lineTo(...P(9.5, 38)); s.absarc(...P(9.5, 47.5), r, 90 * D, 360 * D, false); s.lineTo(...P(19, 38)); s.closePath(); }) }
    ];
  }

  /* Crea una escena en un contenedor. Devuelve un controlador. */
  async function create(container, opts = {}) {
    const THREE = await loadThree();
    const perf = () => document.documentElement.classList.contains('is-perf');
    const reduced = () => document.documentElement.classList.contains('is-reduced');

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) { throw new Error('WebGL no disponible'); }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    renderer.domElement.className = 'logo3d__canvas';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 1000);
    camera.position.set(0, 0, opts.distance || 150);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x334055, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 0.95); key.position.set(40, 60, 90); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9db8ff, 0.55); rim.position.set(-80, -30, -40); scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);
    const pieces = buildShapes(THREE).map((p, i) => {
      const geo = new THREE.ExtrudeGeometry(p.shape, { depth: 5, bevelEnabled: true, bevelThickness: 1.1, bevelSize: 0.9, bevelSegments: 4, curveSegments: 36 });
      geo.translate(0, 0, -2.5);
      geo.computeBoundingBox();
      const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
      // Acabado brillante opcional (laca con capa transparente) para planos de «producto»
      const mat = opts.glossy
        ? new THREE.MeshPhysicalMaterial({ color: p.color, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12 })
        : new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.32, metalness: 0.06 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = { center: c, i };
      group.add(mesh);
      return mesh;
    });

    // Estado
    const rot = { x: -0.25, y: 0.55, tx: -0.25, ty: 0.55 };
    let explode = 0, explodeTarget = 0;
    let running = false, raf = 0, idleTime = 0, lastT = 0, disposed = false;
    const autoRotate = opts.autoRotate !== false;

    function layout(e) {
      pieces.forEach((m) => {
        const c = m.userData.center;
        const dir = new THREE.Vector3(c.x, c.y, 0).normalize();
        m.position.set(dir.x * e * 14, dir.y * e * 14, (m.userData.i - 2) * e * 9);
        m.rotation.z = (m.userData.i % 2 ? 1 : -1) * e * 0.12;
      });
    }
    function resize() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(perf() ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderOnce();
    }
    function renderOnce() {
      group.rotation.x = rot.x; group.rotation.y = rot.y;
      layout(explode);
      renderer.render(scene, camera);
    }
    function tick(t) {
      if (!running || disposed) return;
      const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
      idleTime += dt;
      if (autoRotate && !dragging && idleTime > 1.5 && !reduced()) rot.ty += dt * 0.35;
      rot.x += (rot.tx - rot.x) * 0.08; rot.y += (rot.ty - rot.y) * 0.08;
      explode += (explodeTarget - explode) * 0.1;
      renderOnce();
      raf = requestAnimationFrame(tick);
    }
    function resume() { if (running || disposed) return; running = true; lastT = performance.now(); raf = requestAnimationFrame(tick); }
    function pause() { running = false; cancelAnimationFrame(raf); }

    // Arrastrar para girar
    let dragging = null;
    const onDown = (e) => { if (opts.interactive === false || e.button !== 0) return; dragging = { x: e.clientX, y: e.clientY, rx: rot.tx, ry: rot.ty }; container.setPointerCapture(e.pointerId); container.classList.add('is-dragging'); resume(); };
    const onMove = (e) => { if (!dragging) return; idleTime = 0; rot.ty = dragging.ry + (e.clientX - dragging.x) * 0.012; rot.tx = Math.max(-1.2, Math.min(1.2, dragging.rx + (e.clientY - dragging.y) * 0.012)); };
    const onUp = () => { dragging = null; container.classList.remove('is-dragging'); };
    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerup', onUp);
    container.addEventListener('pointercancel', onUp);

    const ro = new ResizeObserver(resize); ro.observe(container);
    resize();

    return {
      resume, pause, renderOnce,
      setExplode(v) { explodeTarget = v; idleTime = 0; if (!running) { explode = v; renderOnce(); } },
      setRotation(x, y) { rot.tx = x; rot.ty = y; idleTime = -1e9; if (!running) { rot.x = x; rot.y = y; renderOnce(); } },
      reset() { rot.tx = -0.25; rot.ty = 0.55; explodeTarget = 0; idleTime = 0; },
      spin(turns) { rot.ty += Math.PI * 2 * turns; },
      dispose() {
        disposed = true; pause(); ro.disconnect();
        container.removeEventListener('pointerdown', onDown); container.removeEventListener('pointermove', onMove);
        container.removeEventListener('pointerup', onUp); container.removeEventListener('pointercancel', onUp);
        pieces.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
        renderer.dispose();
        if (renderer.forceContextLoss) renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }

  /* Alternativa sin WebGL: el SVG se inclina con CSS 3D al arrastrar */
  function fallback(container, svgWrap) {
    svgWrap.classList.add('is-on');
    let d = null; const rot = { x: 12, y: -18 };
    const apply = () => { svgWrap.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`; };
    container.addEventListener('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, rx: rot.x, ry: rot.y }; container.setPointerCapture(e.pointerId); });
    container.addEventListener('pointermove', (e) => { if (!d) return; rot.y = d.ry + (e.clientX - d.x) * 0.4; rot.x = Math.max(-40, Math.min(40, d.rx - (e.clientY - d.y) * 0.4)); apply(); });
    container.addEventListener('pointerup', () => { d = null; });
    apply();
    return { resume() {}, pause() {}, setExplode(v) { svgWrap.style.setProperty('--ex', v); }, reset() { rot.x = 12; rot.y = -18; apply(); svgWrap.style.setProperty('--ex', 0); }, dispose() {} };
  }

  /* Logotipo interactivo de la portada: se crea la primera vez que se necesita */
  let cover = null, coverPromise = null;
  function ensureCover() {
    if (cover) return Promise.resolve(cover);
    if (coverPromise) return coverPromise;
    const stage = document.getElementById('logo3dStage');
    const fb = document.getElementById('logo3dFallback');
    if (!stage) return Promise.resolve(null);
    const useFallback = !webglOK() || document.documentElement.classList.contains('is-perf');
    coverPromise = (useFallback ? Promise.resolve(fallback(stage, fb)) : create(stage, { distance: 175 }).catch(() => fallback(stage, fb)))
      .then((c) => { cover = c; if (!useFallback) fb.classList.remove('is-on'); return c; });
    return coverPromise;
  }
  const range = document.getElementById('logoExplode');
  if (range) {
    range.value = (FL.state && FL.state.logoExplode) || 0;
    range.addEventListener('input', () => { ensureCover().then((c) => c && c.setExplode(range.value / 100)); FL.state.logoExplode = Number(range.value); FL.save(); });
    document.getElementById('logoReset').addEventListener('click', () => { range.value = 0; ensureCover().then((c) => c && c.reset()); });
  }
  if (FL.hooks) {
    FL.hooks.enter.portada = () => ensureCover().then((c) => { if (c) { c.setExplode((range ? range.value : 0) / 100); c.resume(); } });
    FL.hooks.leave.portada = () => { if (cover) cover.pause(); };
  }
  document.addEventListener('visibilitychange', () => { if (cover) { if (document.hidden) cover.pause(); } });

  FL.Logo3D = { webglOK, loadThree, create, ensureCover, fallback };
})();
