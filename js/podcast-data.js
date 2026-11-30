/* Guion del podcast de preparación, adaptado a la versión Apple de Figma Lab
   (https://rankeh.github.io/Figma/apple/).
   Formato: capítulos con líneas [hablante, texto].
   L = Lucía (presentadora que ya ha dado esta clase)
   M = Marcos (compañero que la prepara contigo)
   Este archivo lo usan podcast.html y la generación de PODCAST_GUION.md. */
window.PODCAST = {
  "title": "Figma Lab · Podcast de preparación",
  "hosts": { "L": "Lucía", "M": "Marcos" },
  "chapters": [
    {
      "title": "Bienvenida",
      "lines": [
        ["L", "Hola, bienvenido a este podcast de preparación. Soy Lucía."],
        ["M", "Y yo soy Marcos. Hoy vamos a preparar contigo la clase sobre Figma usando la versión de la web con estilo Apple: la página de fondo negro con el logotipo en 3D, los titulares enormes y las escenas que se mueven al hacer scroll."],
        ["L", "La idea no es que memorices frases, sino que entiendas cada concepto tan bien que lo puedas contar con tus palabras, como si se lo explicaras a un amigo."],
        ["M", "Vamos a seguir el mismo orden que la web. Primero, cómo se maneja durante la clase. Después, los siete capítulos uno a uno: qué idea tiene que quedar clara, qué decir, qué analogía usar, qué pregunta lanzar y qué hacer en pantalla."],
        ["L", "Y al final, las preguntas difíciles que te pueden hacer y unos consejos para hablar en público. La exposición dura unos treinta y cinco minutos, así que también te iremos diciendo cuánto tiempo dedicar a cada parte."],
        ["M", "Un consejo: escúchalo una vez entero y, el día antes, repite los capítulos que te cuesten más. Empezamos."]
      ]
    },
    {
      "title": "Cómo manejar la web en clase",
      "lines": [
        ["M", "Lucía, esta web es una página larga que se recorre bajando. ¿Cómo la controlo delante de la clase?"],
        ["L", "Con el modo presentación. Pulsas la letra M o el botón azul que pone Presentar, arriba a la derecha. A partir de ahí la web avanza por paradas: con la flecha derecha o la flecha abajo vas a la siguiente, y con la izquierda o la de arriba vuelves a la anterior. También sirven la barra espaciadora y la tecla de avanzar página."],
        ["M", "¿Cuántas paradas hay?"],
        ["L", "Veintinueve. Abajo, en el centro, aparece una pastilla que te dice en qué parada estás y cómo se llama, por ejemplo cinco de veintinueve, Qué se diseña. La barra de colores bajo el menú también te va marcando el avance."],
        ["M", "Hay partes en las que la pantalla se queda quieta mientras bajas."],
        ["L", "Sí, son las escenas fijas. En vez de pasar de largo, cada pulsación de flecha hace avanzar la animación: por ejemplo, en la evolución del diseño cada parada es una fase. No tienes que hacer nada especial, solo seguir pulsando la flecha."],
        ["M", "¿Y las notas?"],
        ["L", "Pulsa la N. Se abre una ventana aparte con lo que tienes que decir en esa parada, la pregunta para la clase, la demostración y un cronómetro. Además te enseña cuál es la siguiente parada. La arrastras a la pantalla de tu portátil y en el proyector dejas la web. Desde esa ventana también puedes avanzar. Ojo: el navegador tiene que permitir ventanas emergentes."],
        ["M", "Y pantalla completa, con la F."],
        ["L", "Exacto. Y con Escape sales del modo presentación. Un último detalle: la web recuerda las respuestas de las actividades. Para empezar la clase limpio, ábrela en una ventana de incógnito, o pulsa el botón Reiniciar del cuestionario antes de empezar."]
      ]
    },
    {
      "title": "Portada y cifras",
      "lines": [
        ["M", "Empezamos por la portada, que impresiona bastante."],
        ["L", "Es la parte más de producto de Apple. Fondo negro, el nombre Figma Lab, el lema Del diseño a la realidad con un degradado de colores, y el logotipo de Figma en 3D, con acabado brillante."],
        ["M", "¿Qué hago ahí?"],
        ["L", "Saluda, preséntate y explica el plan mientras bajas despacio: el logotipo gira y se separa en sus cinco piezas. Puedes decir: esta web la he hecho yo para explicaros Figma, y está diseñada como la página de un producto. Y si quieres, arrastra el logotipo con el ratón para girarlo."],
        ["M", "Y en la portada puedo escribir mi nombre, donde pone Presenta, Tu nombre."],
        ["L", "Sí, hazlo antes de la clase. Una buena pregunta para romper el hielo es: ¿quién ha usado alguna vez Figma, Canva o algo parecido? Cuentas las manos y ya sabes el nivel de la clase."],
        ["M", "La siguiente parada son las cifras."],
        ["L", "Los números cuentan hacia arriba: siete capítulos, unos treinta y cinco minutos, catorce actividades y un archivo compartido. Remata con esa última cifra: un solo archivo compartido por todo el equipo es la idea central de Figma. Todo esto, en un minuto y medio como mucho."]
      ]
    },
    {
      "title": "Capítulo 1: ¿Qué es Figma?",
      "lines": [
        ["M", "Capítulo uno, unos cuatro minutos. El titular aparece en gris y se va encendiendo palabra a palabra: Diseña, Prototipa, Colabora, Entrega."],
        ["L", "Y esas cuatro palabras son justo la definición. Figma es una herramienta para diseñar interfaces, es decir, las pantallas de una app, de una web o de un programa; para convertirlas en prototipos que se pueden pulsar; para colaborar con el equipo; y para entregar el diseño a quien programa."],
        ["M", "Debajo hay un párrafo que se ilumina mientras bajas."],
        ["L", "Ese párrafo es la definición completa. Puedes leerlo en voz alta a la vez que se ilumina: funciona en el navegador, varias personas trabajan a la vez sobre el mismo archivo y hay un único enlace siempre actualizado. La analogía que mejor funciona: Figma es a diseñar pantallas lo que Google Docs es a escribir documentos."],
        ["M", "Luego vienen las tarjetas."],
        ["L", "Son cinco, al estilo de las páginas de Apple. En el navegador: sin instalar nada, aunque también hay apps de escritorio. Tiempo real: cursores con el nombre de cada compañero. Una única fuente de verdad: un enlace siempre al día. El origen: la empresa la fundaron Dylan Field y Evan Wallace en 2012, y la versión uno punto cero llegó en 2016. Y el ecosistema: FigJam, que es una pizarra colaborativa; Dev Mode, pensado para desarrolladores; y la Community, con plantillas y plugins. Menciona también que hay plan gratuito y plan educativo, pero sin dar precios, porque cambian."],
        ["M", "Después, quién lo usa."],
        ["L", "No es solo cosa de diseñadores: también lo usan desarrolladores, product managers, gente de marketing y estudiantes. Y ahí está el interruptor Antes y Con Figma. Púlsalo y lee el primer problema: diseño final versión tres definitivo, paréntesis dos. Pregunta: ¿a quién no le ha pasado tener un archivo así en un trabajo en grupo? Con Figma, en lugar de mandar archivos, compartes un enlace que siempre tiene la última versión."],
        ["M", "Y cierras con los ejemplos."],
        ["L", "Tres tipos de proyecto: una app móvil, una página web y un sistema de diseño. El sistema de diseño es lo que más cuesta entender, así que usa esta analogía: es como un kit de piezas de LEGO de la empresa, con colores, tipografías y botones que todo el equipo reutiliza para que el producto sea coherente."]
      ]
    },
    {
      "title": "Capítulo 2: Figma y la digitalización",
      "lines": [
        ["M", "Capítulo dos, unos cuatro minutos. El titular dice: Del papel a la app. En un solo gesto."],
        ["L", "Y aquí está la primera escena fija, la más espectacular. La pantalla se queda quieta y, con cada pulsación de flecha, el mismo diseño de DAM Planner pasa por cinco fases. No hace falta tocar nada más."],
        ["M", "Vamos fase por fase."],
        ["L", "Uno, papel: un boceto a lápiz con anotaciones. Es rápido y barato, y se sigue usando para empezar; el problema es que no se comparte bien ni se puede pulsar. Dos, diseño digital: el boceto se convierte en una pantalla con colores y tipografía de verdad. Antes, eso se hacía con programas de escritorio y cada uno tenía su archivo, así que aparecían versiones contradictorias."],
        ["M", "Tres, prototipado."],
        ["L", "Aparece una zona azul sobre el botón y una flecha hacia otra pantalla: las pantallas se enlazan para simular la navegación y probar la idea antes de programar. Cuatro, la nube: aparecen cursores de compañeros y un comentario. Un solo archivo, varias personas a la vez, comentarios e historial. Y cinco, desarrollo: el teléfono se aparta y aparece el código HTML y CSS del botón. El equipo de desarrollo convierte el diseño en código."],
        ["M", "¿Y la idea clave?"],
        ["L", "Esta frase, que es el corazón de la asignatura: digitalizar no es solo pasar del papel al ordenador, es cambiar la forma en que trabaja y se comunica un equipo. Pregunta a la clase: ¿en qué fase creéis que se perdía más tiempo cuando no había colaboración? Suelen decir que en la del diseño digital, por los archivos duplicados."],
        ["M", "Y luego, ventajas y limitaciones."],
        ["L", "Son tarjetas que se despliegan al pulsarlas. Abre dos o tres ventajas, por ejemplo colaboración y reutilización, y las tres limitaciones, porque demuestran espíritu crítico. Dependencia tecnológica: necesitas Internet y dependes de una empresa externa. Privacidad: los archivos están en servidores de terceros, así que hay que cuidar con quién se comparten y no subir datos personales. Y curva de aprendizaje: empezar es fácil, dominarlo requiere práctica. Una pregunta que genera debate: ¿qué pasaría si mañana Figma cerrara o cobrara el doble?"]
      ]
    },
    {
      "title": "Capítulo 3: UI y UX",
      "lines": [
        ["M", "Capítulo tres, unos cinco minutos. Titular: Lo que ves. Lo que vives."],
        ["L", "Que es exactamente la diferencia. UI, User Interface, es lo que ves: colores, tipografía, iconos y botones. UX, User Experience, es lo que vives: si consigues lo que querías, con cuánto esfuerzo y si te ha resultado agradable. Analogía del coche: la UI es el volante, los pedales y el salpicadero; la UX es si conducirlo es cómodo, seguro y fácil."],
        ["M", "Y el matiz: son distintas, pero están conectadas."],
        ["L", "Eso es: un texto con poco contraste es un problema de UI, pero hace que no se lea, y eso empeora la UX. Después viene el mini reto ¿UI o UX?: seis frases. Léelas en voz alta y que la clase responda a coro antes de pulsar. Por ejemplo, el botón principal es naranja: UI. Reservar un libro requiere tres pasos: UX. Si me equivoco, el mensaje me explica cómo solucionarlo: UX, porque recuperarse de un error es parte de la experiencia."],
        ["M", "La siguiente parada es nueva: el laboratorio de UX."],
        ["L", "Y es de las mejores. Hay dos teléfonos: la versión A, la original, y Tu versión, que cambias con cuatro deslizadores. A la derecha hay cuatro pautas que se comprueban en directo. Contraste del texto: como mínimo cuatro coma cinco a uno, que es lo que pide la norma de accesibilidad WCAG; la web lo calcula de verdad. Botón fácil de pulsar: unos cuarenta y cuatro píxeles de alto. Jerarquía: que el título mida al menos una vez y media el texto normal. Y espaciado entre campos: dieciséis píxeles o más."],
        ["M", "¿Cómo lo hago en clase?"],
        ["L", "Sube poco a poco el contraste hasta que se ponga en verde, y luego pulsa Aplicar buenas prácticas: todo se corrige de golpe y el marcador llega a cuatro de cuatro. Pregunta: ¿cuál de estas pautas creéis que más afecta a una persona mayor o con poca visión?"],
        ["M", "Y por último, la actividad de comparar."],
        ["L", "Reservar una sala de estudio en la biblioteca, con dos diseños. La A es preciosa, con degradados; la B es sobria y clara. Deja unos segundos, haz votación a mano alzada y pulsa la más votada. Luego, Mostrar análisis: en la A, el texto no se lee, los iconos no dicen qué hacen y los campos no tienen etiqueta; en la B, todo está claro y el botón dice Reservar sala. La frase para recordar: bonito no es lo mismo que usable."]
      ]
    },
    {
      "title": "Capítulo 4: Conociendo Figma",
      "lines": [
        ["M", "Capítulo cuatro, unos cinco minutos. Titular: Un editor entero. En tus manos."],
        ["L", "Aquí está el editor educativo. Lo primero, y no te lo saltes: es una simulación hecha con HTML, CSS y JavaScript, no el editor real de Figma. Tiene la misma organización: la barra de herramientas arriba, el panel de capas a la izquierda, el lienzo en el centro y el panel de propiedades a la derecha."],
        ["M", "¿En qué orden lo explico?"],
        ["L", "Usa los botones de conceptos de arriba. La barra de herramientas tiene mover, frame, rectángulo, elipse, texto, imagen y comentarios; en Figma real cada una tiene su atajo: V, F, R, O y T. El panel de capas muestra todos los elementos en forma de árbol, como el DOM de HTML. Y el frame es lo más importante: dilo así, un frame es una pantalla de tu app."],
        ["M", "Y luego, demostración en directo."],
        ["L", "Cambia el título por el nombre de un compañero, que siempre hace gracia. Elige el rectángulo y haz clic dentro del frame para crear uno, cámbiale el color y arrástralo. Y enseña algo que impresiona: pulsa Control más Z para deshacer y Control más Mayúsculas más Z para rehacer. También puedes subir o bajar la capa desde el panel derecho y ver cómo cambia qué queda encima."],
        ["M", "Y la siguiente parada es la segunda escena fija."],
        ["L", "Las capas en profundidad. Es la misma pantalla del editor, pero con cada pulsación de flecha se separa en capas, como en una vista explosionada de producto: el fondo, la cabecera, la imagen, el avatar, el título, el botón y su texto. La idea clave: lo que se ve plano es una pila de capas, y el orden del panel de capas decide qué queda encima."],
        ["M", "Una analogía."],
        ["L", "Como hojas de acetato superpuestas, o como el z-index en CSS. Pregunta: si el texto del botón estuviera por debajo del rectángulo naranja, ¿qué pasaría? Respuesta: que no se vería. Y si quieres, pulsa una capa de la lista para destacarla o arrastra para girar la pila."]
      ]
    },
    {
      "title": "Capítulo 5: Componentes y Auto Layout",
      "lines": [
        ["M", "Capítulo cinco, unos seis minutos. Titular: Diseña una vez. Úsalo mil."],
        ["L", "Empieza con una pregunta: si vuestra app tiene cuarenta pantallas con el mismo botón y os piden cambiarle el color, ¿lo cambiaríais cuarenta veces? Para eso existen los componentes."],
        ["M", "Las definiciones."],
        ["L", "Componente principal: el molde, se diseña una vez. Instancia: cada copia enlazada; si cambias el molde, cambian todas. Override: un cambio propio de una instancia, como un texto distinto, que se mantiene. Variantes: versiones del mismo componente, como primario, secundario o desactivado. Y la analogía para DAM: el componente es como una clase y las instancias, como objetos. Aclara que es una analogía, no una equivalencia exacta."],
        ["M", "Y la demo del componente."],
        ["L", "Arriba está el componente principal, y unas líneas moradas discontinuas, animadas, lo unen con sus tres instancias. Cambia el texto a Enviar: las instancias uno y dos cambian solas. La tres tiene un override y mantiene Cancelar, pero si cambias el color, ese sí lo hereda. Es la diferencia clave entre heredar y sobrescribir. Si desmarcas el override, vuelve a poner Enviar."],
        ["M", "Y Auto Layout."],
        ["L", "Auto Layout coloca los elementos en fila o en columna, con una separación y un relleno, y el contenedor se adapta solo. Pulsa Vertical y la tarjeta se reorganiza. Escribe un texto largo en el botón y la tarjeta crece. Y prueba los tres modos de ancho, que son los de Figma: Hug, que abraza el contenido; Fijo, con un ancho concreto; y Fill, que ocupa todo el espacio disponible."],
        ["M", "Y el código."],
        ["L", "Es el momento clave para DAM. Señala el código: lo que acabas de hacer es display flex, flex direction, gap y padding en CSS. Y si pulsas la pestaña Jetpack Compose, sale lo mismo con Row o Column. Pregunta: ¿qué propiedad de CSS usaríais para separar elementos dieciséis píxeles? La respuesta es gap."]
      ]
    },
    {
      "title": "Capítulo 6: Prototipado y colaboración",
      "lines": [
        ["M", "Capítulo seis, unos seis minutos y medio. Titular: Pruébalo. Antes de programarlo."],
        ["L", "Primero, las tres fases con las pestañas. Wireframe: solo estructura, cajas y rayas grises. Alta fidelidad: el aspecto final. Prototipo: lo mismo, pero con zonas pulsables. Analogía: plano, maqueta y piso piloto antes de construir el edificio. Y la idea clave: cuanto antes encuentras un problema, más barato es arreglarlo."],
        ["M", "Luego viene el modo Prototype con el teléfono en 3D."],
        ["L", "Al llegar, el teléfono gira y se pone de frente. A la izquierda están las tres pantallas de DAM Planner unidas con líneas azules: así se ve el modo Prototype de Figma. Cada línea sale de una zona interactiva, que es el nodo, y llega a la pantalla de destino. Pulsa Ejecutar prototipo y usa el teléfono: Entrar, luego la primera tarea, después Volver. Fíjate en que la línea de la conexión que usas se ilumina."],
        ["M", "Y la tarjeta de la derecha."],
        ["L", "Explica cómo se define cada interacción: un desencadenante, como al hacer clic; una acción, como navegar a otra pantalla; y una animación. Además puedes arrastrar el borde del teléfono para girarlo y enseñar que es un objeto 3D."],
        ["M", "Después, la sesión colaborativa."],
        ["L", "Deja muy claro que es una simulación: los cursores están programados, no es gente real conectada. Pulsa Reproducir sesión: Ana selecciona el botón y le cambia el color, Leo ajusta la imagen y la profesora deja un comentario sobre el contraste del título. Cada cambio aparece en el historial de versiones. Luego escribe una respuesta en el hilo y pulsa Resolver hilo. Pregunta: ¿qué ventaja tiene comentar sobre el diseño en lugar de por WhatsApp? Que el comentario queda en el sitio exacto y no se pierde."],
        ["M", "Y cierras el capítulo con Figma y DAM."],
        ["L", "Recorre el flujo: diseño, entrega a desarrollo, que se llama handoff, desarrollo y pruebas. La tabla compara cada concepto: un frame es un contenedor, Auto Layout es flexbox o Row y Column, un componente es un componente reutilizable o una función Composable. Y el mensaje que no puedes saltarte, léelo despacio: Figma no convierte automáticamente cualquier diseño en una aplicación funcional. Da información y código de referencia, pero la lógica, los datos, la seguridad y la accesibilidad los programamos nosotros."]
      ]
    },
    {
      "title": "Capítulo 7: Evaluación y conclusiones",
      "lines": [
        ["M", "Último capítulo, unos cuatro minutos. Titular: Ocho preguntas. Una nota."],
        ["L", "La dinámica: lees la pregunta en voz alta, dejas unos diez segundos, la clase vota con los dedos, uno, dos, tres o cuatro, y pulsas la opción más votada. Aparece si es correcta y una explicación, que comentas en una frase. Y recuerda que arriba a la derecha tienes el botón Reiniciar, por si quieres repetirlo o lo dejaste a medias en un ensayo."],
        ["M", "Repasemos las respuestas."],
        ["L", "Uno: Figma es una herramienta colaborativa de diseño de interfaces y prototipado. Dos: la UX es cómo vive la persona el uso del producto, con facilidad, eficiencia y satisfacción. Tres: si cambias el componente principal, las instancias se actualizan y mantienen sus overrides. Cuatro: Auto Layout se parece a Flexbox en CSS."],
        ["M", "Sigue."],
        ["L", "Cinco: la fase que solo muestra la estructura es el wireframe. Seis: Figma facilita la comunicación con medidas, estilos y código de referencia, pero la lógica la programa el equipo. Siete: una limitación real es que depende de la conexión y de un servicio en la nube de terceros, lo que afecta a la privacidad. Y ocho: en la pestaña Prototype, una interacción se define con desencadenante, acción y animación. Si vas justo de tiempo, haz solo la uno, la tres, la cuatro y la seis."],
        ["M", "Y las conclusiones, en fondo negro."],
        ["L", "Tres columnas en un minuto. Ventajas: colaboración en tiempo real, componentes y Auto Layout, prototipos para validar antes de programar y mejor comunicación entre diseño y desarrollo. Limitaciones: depende de Internet y de una empresa externa, hay que cuidar la privacidad, requiere práctica y no sustituye a programar ni a probar con usuarios reales. Y aplicaciones profesionales: apps, webs, programas de escritorio, sistemas de diseño y pruebas con usuarios."],
        ["M", "¿Y la frase final?"],
        ["L", "Diseñar antes de programar ahorra tiempo, reduce errores y pone a las personas en el centro. Dila despacio, haz una pausa y pasa a la última parada: «¡Gracias!», con las fuentes. Comenta que priorizan la documentación oficial de Figma, da las gracias y abre el turno de preguntas."]
      ]
    },
    {
      "title": "Preguntas difíciles",
      "lines": [
        ["M", "Hablemos de las preguntas que te pueden hacer. ¿Figma es gratis?"],
        ["L", "Tiene un plan gratuito con límites y un plan educativo para estudiantes y docentes verificados. Los planes de empresa son de pago. Añade que conviene consultarlo en su web, porque cambia a menudo."],
        ["M", "¿Figma me programa la app?"],
        ["L", "No. Ofrece inspección y fragmentos de código como referencia, pero la aplicación funcional, con su lógica, sus datos y su seguridad, hay que programarla. Es la idea del capítulo seis."],
        ["M", "¿Has hecho tú esta web?"],
        ["L", "Te lo van a preguntar seguro. Puedes contar que es una web en HTML, CSS y JavaScript, con librerías como GSAP para las animaciones y Three.js para el 3D, publicada gratis en GitHub Pages. Y que el diseño se inspira en las páginas de producto de Apple, pero no es una web de Apple ni de Figma."],
        ["M", "¿Y qué alternativas hay a Figma?"],
        ["L", "Hay otras herramientas de diseño de interfaces, por ejemplo Penpot, que es de código abierto, o Sketch, que solo funciona en Mac. Lo importante: componentes, Auto Layout y prototipos son ideas comunes a casi todas. Lo que aprendes con Figma te sirve en cualquiera."],
        ["M", "¿Y si te preguntan algo que no sabes?"],
        ["L", "La mejor respuesta: buena pregunta, lo consulto en la documentación oficial y os lo cuento. Es mucho mejor que inventar."]
      ]
    },
    {
      "title": "Consejos finales y repaso",
      "lines": [
        ["M", "Para terminar, consejos para el día de la clase."],
        ["L", "Primero, la lista antes de empezar: abrir la web en una ventana de incógnito o reiniciar el cuestionario, escribir tu nombre en la portada, abrir las notas con la N y llevarlas a tu portátil, poner pantalla completa con la F en el proyector y activar el modo presentación con la M."],
        ["M", "Segundo, el tiempo."],
        ["L", "Mira el cronómetro de la ventana de notas. Como referencia: a los diez minutos deberías estar terminando el capítulo dos; a los veinte, el capítulo cuatro; y a los treinta, el seis. Si vas con retraso, recorta el cuestionario, nunca la actividad de UI y UX ni las escenas en 3D, que son las que más enganchan."],
        ["M", "Tercero, cómo hablar."],
        ["L", "No leas la pantalla: la clase ya sabe leer. Mira a la gente, señala lo que explicas y, en las escenas fijas, deja que la animación respire antes de hablar. Cuando lances una pregunta, espera de verdad unos segundos. Y si te pones nervioso, mira las notas y vuelve a la idea clave del capítulo."],
        ["M", "Pues hagamos el repaso final en una frase por capítulo. Capítulo uno."],
        ["L", "Figma sirve para diseñar, prototipar, colaborar y entregar a desarrollo, en el navegador y en tiempo real."],
        ["M", "Capítulo dos."],
        ["L", "Del papel a la app en cinco fases. Digitalizar es cambiar cómo trabaja y se comunica el equipo, con ventajas y también limitaciones."],
        ["M", "Capítulo tres."],
        ["L", "UI es lo que ves, UX es lo que vives. Bonito no es lo mismo que usable, y la accesibilidad se puede medir."],
        ["M", "Capítulo cuatro."],
        ["L", "Herramientas, capas, lienzo y propiedades. Un frame es una pantalla, y las capas son una pila que decide qué queda encima."],
        ["M", "Capítulo cinco."],
        ["L", "El componente es el molde y la instancia, la copia, como clase y objeto. Auto Layout es flexbox."],
        ["M", "Capítulo seis."],
        ["L", "Wireframe, alta fidelidad y prototipo. Conexiones con desencadenante, acción y animación. Se colabora en el mismo archivo. Y Figma no convierte el diseño en una app: eso lo programamos nosotros."],
        ["M", "Y capítulo siete."],
        ["L", "Diseñar antes de programar ahorra tiempo, reduce errores y pone a las personas en el centro."],
        ["M", "Pues ya lo tienes. Si eres capaz de decir esas siete frases con tus palabras, la clase va a salir genial."],
        ["L", "Practícala una vez en voz alta con la web en modo presentación y el cronómetro en marcha, y verás que se pasa volando. ¡Mucha suerte!"],
        ["M", "¡Suerte con la exposición!"]
      ]
    }
  ]
};
