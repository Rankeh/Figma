/* ==========================================================================
   FIGMA LAB STUDIO · Datos: capítulos y notas del expositor
   Las notas de las diapositivas originales se conservan; se añaden las de
   los frames nuevos.
   ========================================================================== */
(function () {
  'use strict';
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


  /* Notas de los frames nuevos de Studio */
  Object.assign(NOTES, {
    'portada': {
      t: 1,
      say: ['Abre el archivo con la intro: deja que la clase vea cómo se dibuja el logotipo.', 'Frase de arranque: «Esto parece Figma, pero es una web que he programado yo para explicaros Figma».', 'Gira el logotipo 3D y separa sus piezas: cinco formas simples forman una marca, igual que una interfaz se construye con piezas pequeñas.'],
      ask: '¿Quién ha usado alguna vez Figma, Canva o una herramienta parecida?',
      demo: 'Pulsa «Ver todo el proyecto» para enseñar el lienzo completo y después → para empezar.'
    },
    'evolucion': {
      t: 2.5,
      say: ['Arrastra el deslizador despacio: papel → diseño digital → prototipado → nube → desarrollo.', 'Señala cómo el mismo diseño cambia de forma: boceto, pantalla de alta fidelidad, zonas pulsables, cursores de compañeros y, al final, código.', 'Idea clave: digitalizar no es solo pasar del papel al ordenador, es cambiar cómo trabaja y se comunica el equipo.'],
      ask: '¿En qué fase creéis que se perdía más tiempo cuando no había colaboración?',
      demo: 'Pulsa «Reproducir la evolución» o haz clic en cada fase.'
    },
    'laboratorio-ux': {
      t: 1.5,
      say: ['La versión A es la de la actividad siguiente, pero aquí la podemos arreglar.', 'Sube el contraste hasta que el indicador marque 4,5:1 o más (WCAG AA).', 'Haz el botón más alto, aumenta el título para crear jerarquía y separa los campos.', 'Cada pauta cumplida mejora la UX sin cambiar la idea de la pantalla.'],
      ask: '¿Cuál de las cuatro pautas creéis que más afecta a una persona mayor o con poca visión?',
      demo: 'Pulsa «Aplicar buenas prácticas» para ver la versión corregida de golpe.'
    },
    'capas-3d': {
      t: 1.5,
      say: ['Es la misma pantalla del editor, pero separada en capas.', 'El orden del panel de capas es el orden en profundidad: lo de arriba de la lista se ve por encima.', 'Analogía: como hojas de acetato superpuestas, o como el z-index en CSS.'],
      ask: 'Si el texto del botón estuviera por debajo del rectángulo naranja, ¿qué pasaría?',
      demo: 'Arrastra para girar, cambia la separación y pulsa una capa de la lista para destacarla.'
    },
    'prototipo': {
      t: 2,
      say: ['Esto imita el modo Prototype: cada línea azul es una conexión entre una zona interactiva y otra pantalla.', 'Pulsa «Ejecutar prototipo»: el teléfono gira y puedes usar la app.', 'Entrar → Panel → primera tarea → Detalle → Volver. La conexión activa se ilumina.', 'Cada interacción = desencadenante + acción + animación.'],
      ask: '¿Qué pantalla falta para que este flujo esté completo?',
      demo: 'Gira el teléfono arrastrando desde el borde para enseñar que es un objeto 3D.'
    },
    'colaboracion': {
      t: 1.5,
      say: ['Aclara que es una simulación: los cursores están programados.', 'Pulsa «Reproducir sesión»: Ana cambia el color del botón, Leo mueve la imagen y la profe deja un comentario.', 'Cada cambio aparece en el historial de versiones: se puede volver atrás.', 'Responde en el hilo de comentarios y resuélvelo.'],
      ask: '¿Qué ventaja tiene comentar sobre el diseño en lugar de por WhatsApp?',
      demo: 'Escribe una respuesta en los comentarios y pulsa «Resolver hilo».'
    }
  });
  NOTES['ui-ux'].t = 1.5; NOTES['actividad-ux'].t = 2; NOTES['interfaz-figma'].t = 3.5;
  NOTES['componentes'].t = 1.5; NOTES['fidelidad'].t = 1; NOTES['figma-y-dam'].t = 1;
  NOTES['interfaz-figma'].demo = 'Crea un rectángulo, cámbiale el color, deshaz con Ctrl+Z y rehaz con Ctrl+Shift+Z. Sube o baja capas desde el panel derecho.';
  NOTES['demo-componentes'].say.push('Las líneas discontinuas animadas muestran la relación: del componente principal salen sus instancias.');
  NOTES['demo-auto-layout'].say.push('Prueba Hug, Fijo y Fill: en Figma son los modos de tamaño del contenedor.');

  window.FL_DATA = { CHAPTERS, NOTES };
})();
