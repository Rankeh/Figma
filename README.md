# Figma Lab · Del diseño a la realidad

Experiencia educativa interactiva para la exposición de **Digitalización** (1.º de DAM) sobre **Figma** como herramienta de digitalización, diseño de interfaces, prototipado y trabajo colaborativo.

Sustituye a una presentación tradicional: 8 capítulos, 20 diapositivas y 12 actividades funcionales, pensadas para una clase de unos 40 minutos en un proyector 16:9.

> Las simulaciones de este proyecto están hechas con HTML, CSS y JavaScript con fines educativos. **No son el editor real de Figma** ni están afiliadas a Figma, Inc.

---

## Cómo ejecutarlo

### Opción 1 · Live Server (VS Code)
1. Abre la carpeta del proyecto en Visual Studio Code.
2. Instala la extensión **Live Server**.
3. Clic derecho sobre `index.html` → **Open with Live Server**.

### Opción 2 · Cualquier servidor estático
```bash
python3 -m http.server 5500
```
Después abre `http://localhost:5500`.

### Opción 3 · Abrir el archivo directamente
Haz doble clic en `index.html`. Funciona casi todo; en algunos navegadores el guardado del progreso con `file://` puede estar limitado.

**Sin conexión:** la presentación principal funciona sin Internet, porque todos los recursos son locales (no hay CDN, fuentes externas ni librerías). Solo necesitan conexión el taller en Figma real y los enlaces de las fuentes.

---

## Publicar en GitHub Pages (gratis)

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta (con `index.html` en la raíz).
2. En el repositorio, ve a **Settings → Pages**.
3. En **Source**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
4. Guarda. En uno o dos minutos la web estará disponible en `https://TU-USUARIO.github.io/NOMBRE-REPO/`.

Todas las rutas son relativas, así que no hace falta configurar nada más.

---

## Diseño visual (tema editorial)

La web usa un tema de estilo póster y editorial (`css/tema.css`), cargado encima de `css/styles.css`:

- **Tipografía:** Anton para los titulares condensados en mayúsculas, Instrument Serif en cursiva para las palabras clave e Inter para el texto. Son archivos locales en `assets/fonts/`, con licencia SIL Open Font License, así que funcionan sin conexión.
- **Color:** cada diapositiva tiene un tema (`data-theme`): papel, tinta o bloques de color de la paleta de Figma. Las barras, el índice y las notas cambian de color con ella.
- **Movimiento:** transición de cortina entre diapositivas, números de capítulo gigantes en contorno, cintas de texto en movimiento y pegatinas en la portada. Todo se desactiva si el sistema pide reducir el movimiento.

La versión anterior, con fondo oscuro, sigue disponible en `clasica.html`.

---

## Figma Lab Studio (`studio/`)

Versión inmersiva en la que la clase parece un archivo de Figma: **«FIGMA LAB — Del diseño a la realidad.fig»**. Tiene los mismos contenidos, actividades, cuestionario y notas que la versión clásica.

Publicada en `https://TU-USUARIO.github.io/NOMBRE-REPO/studio/`.

**Qué incluye**
- **Interfaz tipo editor:** barra superior con el archivo, modos y avatares; panel de páginas (capítulos), capas (generadas a partir del contenido real) y recursos; panel derecho contextual con las pestañas Diseño, Prototipo e Inspección (CSS leído de los estilos reales); barra de herramientas flotante; zoom y minimapa.
- **Lienzo infinito:** arrastrar para desplazarse, Ctrl + rueda (o pellizco) para hacer zoom centrado en el cursor, Espacio + arrastrar, vista general (⇧1), ajuste al frame (⇧2), vuelos de cámara entre frames, selección de frames y capas con medidas y guías, y comentarios anclados al lienzo (C).
- **Intro cinematográfica** (GSAP): el cursor dibuja las piezas del logotipo, se ensamblan, aparecen la selección y las guías, se despliega la interfaz, el logotipo gana profundidad 3D y la cámara se aleja hasta mostrar el proyecto entero. Se salta con Esc.
- **Experiencias nuevas:** evolución del papel a la app con un deslizador, laboratorio de UI/UX con contraste WCAG medido de verdad, capas en 3D (vista explosionada), editor educativo con deshacer/rehacer y orden de capas, conexiones animadas entre componente e instancias, Auto Layout con Hug/Fijo/Fill, modo Prototype con conexiones y teléfono 3D, y sesión colaborativa simulada (identificada como simulación).
- **3D:** logotipo de 5 piezas con Three.js, que se carga solo cuando hace falta y que se puede girar y separar; capas, teléfono y transiciones con CSS 3D.
- **Modos:** Editor y Presentación (tecla M). La presentación oculta los paneles, encuadra cada frame, se maneja con las flechas y tiene progreso y pantalla completa. Las notas del expositor (tecla N) se abren en otra ventana con cronómetro y vista previa del siguiente frame.
- **Rendimiento:** dependencias locales en `studio/vendor/` (GSAP 3.12.5 y Three.js r149, licencia MIT); resolución 3D limitada; animaciones pausadas fuera de pantalla; modo rendimiento en el menú; respeta `prefers-reduced-motion` (sin intro ni vuelos); alternativa SVG si no hay WebGL.

**Editar el contenido:** `studio/index.html` se genera. Edita `studio/src/index.src.html` o `studio/src/frames.src.html` y ejecuta:

```bash
cd studio && python3 tools/build.py
```

Los frames reutilizados toman su contenido de `clasica.html`, así que un cambio de texto en la versión clásica se refleja en Studio al volver a construir.

Figma es una marca de Figma, Inc. Este proyecto es educativo, no está afiliado a la empresa y no es el editor real.

---

## Versión Apple (`apple/`)

Página de narrativa con scroll inspirada en el lenguaje visual de las páginas de producto de Apple. Es la versión elegida para exponer en clase: tiene los mismos contenidos y actividades, salvo el taller práctico en Figma real (no se hace durante la exposición), y no enlaza a las demás versiones. Publicada en `https://TU-USUARIO.github.io/NOMBRE-REPO/apple/`.

- **Tipografía:** la del sistema (San Francisco en Mac, iPhone e iPad) con Inter como alternativa local. SF Pro no se incluye en el proyecto por su licencia. Titulares grandes con tracking ajustado y texto de 17 px.
- **Estética:** secciones que alternan negro, blanco y gris claro, tarjetas bento de 28 px, botones en píldora azul y barra de navegación translúcida que cambia de tono según la sección.
- **Movimiento (GSAP + ScrollTrigger):**
  - Hero con el logotipo 3D brillante (Three.js), que gira y se separa en piezas al bajar.
  - Titulares que se encienden y texto que se ilumina palabra a palabra.
  - Cifras que cuentan hacia arriba.
  - Escenas fijas en las que el scroll hace avanzar la evolución del diseño y separa las capas en 3D.
  - El teléfono 3D gira al entrar en pantalla.
- **Para dar clase:**
  - Las flechas ← → avanzan parada a parada, también dentro de las escenas fijas.
  - El modo presentación (M o «Presentar») activa también ↑ ↓, Espacio y Av Pág.
  - F pone pantalla completa y N abre las notas del expositor, con la siguiente parada y un cronómetro.
- **Sonido:** efectos generados en el navegador con Web Audio (`apple/js/sound.js`, sin archivos de audio): clic en los botones, acierto y fallo en el cuestionario y las actividades, fanfarria al terminar un reto y un barrido al cambiar de parada con las flechas. El botón del altavoz o la tecla S lo silencian y se recuerda.
- **Accesibilidad y rendimiento:** con `prefers-reduced-motion` no hay escenas fijas ni animaciones de scroll. Sin WebGL se muestra un logotipo SVG. El 3D solo se dibuja mientras el hero está en pantalla.

Reutiliza el código de Studio (`studio/js`, `studio/vendor`). Para regenerarla: `cd apple && python3 tools/build.py`.

---

## Podcast de preparación

`podcast.html` es un podcast de unos 30 minutos para preparar la exposición. Lucía y Marcos repasan cada capítulo: qué decir, analogías, preguntas para la clase, qué pulsar en la web, respuestas del cuestionario y preguntas difíciles.

- La voz la genera el navegador con la Web Speech API, sin servidores ni conexión. Cada presentador tiene una voz distinta.
- Incluye capítulos, velocidad ajustable, transcripción resaltada mientras suena y memoria de la posición.
- El guion completo en texto está en `PODCAST_GUION.md`.
- En Chrome y Edge para Windows, y en Android, las voces en español suelen sonar más naturales. En el móvil, mantén la pantalla encendida.

---

## Estructura

```
figma-lab/
├── index.html              # Estructura semántica: 20 diapositivas, índice, panel del expositor
├── clasica.html            # Versión anterior (tema oscuro)
├── studio/                 # Figma Lab Studio: versión inmersiva tipo editor (ver sección propia)
├── apple/                  # Versión con narrativa de scroll estilo página de producto
├── podcast.html            # Reproductor del podcast de preparación
├── css/
│   ├── styles.css          # Tokens de diseño, componentes, capítulos y responsive
│   └── tema.css            # Tema editorial/póster (tipografías, colores, transiciones)
├── js/
│   ├── app.js              # Navegación, expositor, guardado y todas las actividades
│   └── podcast-data.js     # Guion del podcast (lo usa podcast.html)
├── assets/
│   ├── fonts/              # Anton, Instrument Serif e Inter (OFL)
│   ├── favicon.svg
│   └── img/
│       ├── avatar.svg      # Avatar de ejemplo
│       └── paisaje.svg     # Ilustración usada como «imagen» en las maquetas
├── README.md
├── GUION_EXPOSICION.md     # Guion completo para el expositor
└── PODCAST_GUION.md        # Transcripción del podcast
```

---

## Contenido

| Cap. | Tema | Tiempo | Actividades |
|---|---|---|---|
| — | Portada | 1 min | Nombre de quien presenta editable |
| 01 | ¿Qué es Figma? | 4 min | Interruptor «Antes / Con Figma» |
| 02 | Figma y la digitalización | 4 min | Línea temporal interactiva con reproducción automática · Tarjetas de ventajas y limitaciones |
| 03 | UI y UX | 5 min | Reto «¿UI o UX?» con puntuación · Comparar dos interfaces con análisis |
| 04 | Conociendo Figma | 5 min | Simulador: herramientas, capas, lienzo y propiedades. Se puede crear, seleccionar, arrastrar, editar y borrar |
| 05 | Componentes y Auto Layout | 6 min | Componente principal → instancias (con override y variantes) · Auto Layout con código CSS y Jetpack Compose en directo |
| 06 | Prototipado y colaboración | 6 min | Selector wireframe / alta fidelidad / prototipo · Prototipo navegable de 3 pantallas · Comentarios · Historial de versiones |
| 07 | Taller práctico | 6 min | Guía de 12 pasos para crear **DAM Planner** en Figma real, con lista de pasos completados |
| 08 | Evaluación y conclusiones | 4 min | Cuestionario de 8 preguntas con corrección, explicación, puntuación y reinicio |

---

## Funcionalidades generales

| Función | Cómo usarla |
|---|---|
| Navegar | <kbd>←</kbd> <kbd>→</kbd>, <kbd>Re Pág</kbd> / <kbd>Av Pág</kbd>, botones inferiores o capítulos de la barra inferior |
| Primera / última diapositiva | <kbd>Inicio</kbd> / <kbd>Fin</kbd> |
| Índice | Botón **Índice** o tecla <kbd>I</kbd> (marca las diapositivas vistas) |
| Modo expositor | Botón **Expositor** o <kbd>N</kbd>: notas, pregunta para la clase, demostración, tiempos y cronómetro |
| Notas en segunda pantalla | Botón **2.ª pantalla** o <kbd>P</kbd>: abre una ventana independiente que se sincroniza y permite avanzar |
| Pantalla completa | Botón o <kbd>F</kbd> |
| Cerrar paneles | <kbd>Esc</kbd> |
| Reiniciar | Botón **Reiniciar**: borra el progreso guardado |
| Enlace directo | Cada diapositiva tiene su ancla, por ejemplo `#interfaz-figma` |

**Guardado automático (localStorage):** diapositiva actual, diapositivas vistas, cronómetro, nombre de quien presenta, respuestas del reto UI/UX, voto de la comparación, lienzo del simulador, ajustes de las demos, pasos del taller y cuestionario.

**Cronómetro:** arranca solo al salir de la portada. Se puede pausar o reiniciar desde el modo expositor.

> Para usar la ventana de notas, el navegador debe permitir ventanas emergentes para el sitio. Si recargas la página principal, vuelve a pulsar **2.ª pantalla** para reconectarla.

### Uso recomendado con dos pantallas
1. Duplica o extiende la pantalla con el proyector.
2. Abre la web en el navegador y pulsa **2.ª pantalla** (<kbd>P</kbd>).
3. Deja la ventana de notas en tu portátil y la web en el proyector, en pantalla completa (<kbd>F</kbd>).
4. Puedes avanzar desde cualquiera de las dos ventanas.

---

## Decisiones técnicas

- **HTML5, CSS3 y JavaScript vanilla**, sin dependencias, sin backend y sin servicios de pago.
- **HTML semántico y accesibilidad:** `main`, `section`, `header`, `nav`, `aside`, `figure`, tablas con `caption` y `scope`, `aria-pressed` / `aria-checked` / `aria-selected` en los controles, `aria-live` en las zonas que cambian, diálogo de índice con foco atrapado, enlace para saltar al contenido, `inert` en las diapositivas ocultas y foco visible.
- **Movimiento reducido:** se respeta `prefers-reduced-motion`.
- **Diseño para proyector:** el tamaño base de la tipografía escala con el ancho y el alto de la ventana (`clamp` + `min(vw, vh)`) para aprovechar las pantallas 16:9 sin desbordes. Se ha probado a 1920×1080, 1366×768 y en móvil.
- **Iconos:** sprite SVG propio en `index.html`, con un trazo coherente. Va dentro del HTML para que funcione también abriendo el archivo directamente.
- **Tipografía:** pila de fuentes del sistema (Inter, si está instalada; si no, Segoe UI, SF Pro o Roboto) para no depender de Internet.
- **Marca propia:** el logotipo de Figma Lab son cuatro formas con la paleta indicada. No reproduce el logotipo oficial de Figma.

---

## Personalización rápida

- **Tiempos de los capítulos:** `CHAPTERS` en `js/app.js`.
- **Notas del expositor:** `NOTES` en `js/app.js` (una entrada por `data-id` de diapositiva).
- **Preguntas del cuestionario:** `QUIZ` en `js/app.js`.
- **Pasos del taller:** `WS_STEPS` en `js/app.js`.
- **Colores:** variables al principio de `css/styles.css`.

---

## Fuentes

Las referencias están en la última diapositiva y dan prioridad a la documentación oficial de Figma (Help Center, Figma for Education, Pricing, Community y REST API). Las funciones y los planes de Figma cambian con frecuencia: revisa la documentación oficial antes de la exposición.
