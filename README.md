# Fiesta Party

Juegos de fiesta multijugador. HTML, CSS y JavaScript puro (módulos ES), Firebase Realtime Database y GitHub Pages. Sin frameworks.

## Dónde va cada cosa
| Qué | Dónde |
|---|---|
| Estructura de la página | `index.html` (nunca lleva lógica ni preguntas) |
| Datos de Firebase | `config.js` |
| Lógica y pantallas | `js/` |
| Reglas de cada modo de juego | `games/` |
| Preguntas, verdades, retos, categorías y ajustes | `data/` (JSON) |
| Reglas de seguridad de Firebase | `firebase/database.rules.json` |

Los archivos de las etapas futuras ya existen y están vacíos a propósito. Cada uno dice en su primera línea a qué etapa pertenece.

## Estado de las etapas
1.5 Cimientos y conexión a Firebase: **hecha** · 2 Perfil y personajes · 3 Menú y catálogo · 4 Salas y lobby (aquí se publican las reglas) · 5 Modo un solo celular · 6 Motor de juegos · 7 Categorías e intensidades · 8 Sistema JSON · 9 Otros modos · 10 Pruebas.

## Probar en tu PC
Los módulos ES y los JSON **no funcionan abriendo `index.html` con doble clic**. Usa un servidor local:
- VS Code: extensión *Live Server* → clic derecho en `index.html` → *Open with Live Server*.
- O en la carpeta del proyecto: `python -m http.server 8000` y abre `http://localhost:8000`.

## Firebase (proyecto nuevo, aparte de juego-fiesta)
1. Crea un proyecto en la consola de Firebase.
2. Compilación → **Realtime Database** → Crear base de datos.
3. Compilación → **Authentication** → Método de acceso → **Anónimo** → Habilitar.
4. Configuración del proyecto → Tus apps → registra una app web y copia los valores en `config.js`.

## Avisos importantes
- **No publiques `firebase/database.rules.json` hasta la Etapa 4.** Exige sesión anónima y la app de la Etapa 4 está preparada para eso. Hasta entonces, mantén las reglas de prueba de tu proyecto nuevo.
- GitHub Pages distingue mayúsculas de minúsculas: `games/` y `Games/` no son lo mismo.
- Al cambiar un archivo JSON, GitHub Pages puede tardar unos minutos en mostrarlo.

## v7.3 — Rejugabilidad
- Mazo inteligente: prioriza preguntas nunca seleccionadas y, al agotarse, reutiliza las más antiguas.
- Alterna temas y tipos de votación cuando el contenido disponible lo permite.
- Historial compartido entre modo local y anfitrión online en el mismo navegador. Se guardan los IDs seleccionados al comenzar una partida (incluso si se abandona); si el navegador bloquea localStorage, solo se conserva en memoria durante la sesión.
- Banco de 300 preguntas activas: 50/87 Amigos, 44/38 Pareja y 43/38 Fiesta (Normal/Picante).
- El campo opcional `tema` permite clasificar preguntas nuevas sin modificar el motor. Mantener IDs únicos y estables; conservar `votos` para las preguntas que relacionan jugadores.
- Actualizar juntos los archivos JS y preguntas.json. Todos los jugadores online deben cargar la versión nueva. No se cambian reglas de Firebase ni configuración.
- Pruebas del algoritmo: `node tests/mazo.test.mjs` (Node 24).

## v7.3.1 — Correcciones
- El temporizador conserva el progreso real al repintar y reserva un ancho fijo para los segundos.
- La firma de contenido detecta cambios de texto, tema, votos y demás campos, además de IDs; es estable ante reordenamiento. Los clientes online deben actualizarse juntos.
- El historial vuelve a leer el almacenamiento antes de seleccionar y registrar. Web Locks, cuando está disponible, serializa el inicio entre pestañas del mismo navegador. Sin Web Locks aún puede haber una carrera si se inician dos partidas exactamente a la vez.
- No se modifican preguntas, categorías, configuración ni reglas Firebase.
- Pruebas: `node tests/mazo.test.mjs` (Node 24).

## Fase 8 — Gestión privada de contenido JSON
- El editor independiente `Fiesta-Party-Editor-Privado.html` se entrega aparte del juego. Abrirlo con doble clic en el navegador. No hace falta iniciar sesión, lanzar un servidor ni subirlo a GitHub.
- Selecciona el modo/archivo, abre el JSON correspondiente desde `data/content/`, busca la pregunta y edítala. Puedes agregar, activar o desactivar contenido, seleccionar categorías, intensidad, tema y número de votos.
- Guarda los cambios en el editor y descarga el JSON validado. Sustituye el archivo correspondiente conservando exactamente su nombre y ubicación. Los IDs existentes son estables. Los nuevos se generan automáticamente. No elimines IDs ya publicados si solo quieres ocultar contenido: usa desactivar.
- El editor no escribe en Firebase ni en GitHub. El usuario controla la publicación. Nunca subas el editor privado al repositorio público.
- El contrato de los JSON está en `js/content-schema.js`. Valida categorías Amigos/Pareja/Fiesta e intensidades Normal/Picante, IDs de hasta 40 caracteres, tipo, texto, estado y propiedades opcionales. Los otros modos tienen contenedores válidos vacíos y siguen deshabilitados hasta la fase 9; su contrato es preparatorio.
- Al actualizar contenido, recarga todos los clientes antes de comenzar nuevas partidas online. No cambies el JSON durante una partida en curso.
- Validación de todos los JSON: `node tools/validar-contenido.mjs`.
- Pruebas (desde la carpeta del proyecto, Node 24): `node tests/mazo.test.mjs`, `node tests/contenido.test.mjs`, `node tests/simulacion-local.mjs`, `node tests/simulacion-online.mjs`. Si el editor está al lado de la carpeta del proyecto, también `node tests/editor.test.mjs` (DOM simulado).
- Se conservan las 300 preguntas y los ajustes de la v7.3.1 intactos. No se modifican Firebase, el temporizador ni los personajes.

## Fase 9.1 — Yo nunca nunca
- Nuevo modo disponible en catálogo, local y online. 120 frases (20 por categoría e intensidad).
- En local, el grupo marca a quienes sí lo hicieron; cero seleccionados significa que nadie lo hizo. En online cada jugador confirma sí/no; el temporizador permite no responder. El resultado distingue sí, nunca y sin respuesta.
- La pantalla final muestra un resumen de rondas, no un ranking por confesiones. Las respuestas no son anónimas a nivel de la base de datos: la interfaz muestra totales, pero los miembros de la sala pueden leer los votos según las reglas existentes.
- Reutiliza el mazo inteligente, la firma de contenido, el temporizador y el transporte. No exige beber ni realizar acciones.
- El editor privado de fase 8 ya admite frases.json; no es necesario modificarlo.
- Pruebas: node tests/yo-nunca.test.mjs, node tests/yo-nunca-online.test.mjs, node tests/yo-nunca-ui.test.mjs (DOM simulado). Online usa un servidor simulado, no Firebase real.
- A o B y Verdad o reto siguen deshabilitados hasta las siguientes subfases.

## Fase 10.0 — Verdad o reto
- Disponible en local y online, con selección de verdad, reto o pasar sin penalización.
- 90 verdades y 90 retos: 15 de cada tipo por combinación de categoría e intensidad.
- Cada turno reserva dos cartas diferentes (una de cada tipo); solo se presenta la elegida. Se registran ambas en el mazo al comenzar para reducir repetición entre partidas.
- El jugador de turno elige en línea; el jugador o anfitrión termina el turno; el anfitrión avanza. Los desconectados se omiten al seleccionar el siguiente turno.
- Sin reloj obligatorio ni castigos. El modo A o B permanece pendiente. El editor privado no se incluye ni modifica.
- Incluye banco actualizado de Yo nunca nunca (168 frases). Las reglas de Firebase no cambian respecto a 9.1.
- Pruebas: ejecutar desde esta carpeta `node tools/validar-contenido.mjs` y `for f in tests/*.mjs; do node "$f" || exit 1; done`. Las pruebas online usan Firebase simulado, no una sala real.

## Fase 10.1 — Salvavidas Shot
- Botón independiente junto a la cabecera de Verdad o Reto, antes y después de elegir carta.
- 1 salvavidas por jugador hasta 10 turnos; 2 desde 11 turnos. Se recuperan al reiniciar la partida.
- Dado de 1 a 3 fichas simbólicas y brindis opcional (sin obligación de beber); conservar el paso gratuito.
- El resultado se almacena en Firebase una sola vez por turno y los clientes lo leen. El dado se genera en el cliente, no es un sistema de azar verificable criptográficamente.
- **Necesario:** publicar las reglas de `firebase/database.rules.json` en Firebase Realtime Database antes de probar la versión online. Contienen el permiso de la nueva rama salvavidas. Las pruebas usan un transporte simulado, no el emulador oficial ni la base real.
- Cambios respecto de 10.0: js/partida-ui.js, js/transport-local.js, js/transport-online.js, js/content-manager.js, css/styles.css, firebase/database.rules.json. Los bancos de verdades y retos incluyen las 250 cartas revisadas (si ya se subieron, no hay que repetir esa actualización).

## v11.6.1 — Mantenimiento técnico

- Se conserva la interfaz 11.6, el catálogo, las 648 cartas y el configurador Firebase.
- Reloj: se detiene al llegar a cero; si la revelación no llega, reintenta la misma ronda cada tres segundos una vez terminada la operación anterior. Se cancela al navegar.
- El cambio de modo ignora resultados de cargas antiguas; los archivos de contenido se descargan en paralelo, sin peticiones duplicadas durante la sesión.
- Inicio y avance online usan transacciones que comprueban el estado y anfitrión; reinicio actualiza meta, votos y salvavidas juntos. Se rechazan acciones obsoletas y votos inválidos.
- Los votos ajenos no reconstruyen la pantalla de pregunta. El catálogo de avatares conserva su geometría y colores; reutiliza plantillas SVG con identificadores únicos.
- Navegación con comprobación de vigencia después de cargas; cerrados los temporizadores y las suscripciones al salir.
- Control de caché uniforme en los módulos y hojas de estilo.
- Firebase: reglas propuestas para respuestas por modo, impedir revelación anticipada por jugadores que no son anfitriones y registrar desconexiones. El anfitrión puede limpiar plazas desconectadas más de 15 minutos en el lobby; una transacción protege a quien ya se reconectó. No borra salas abandonadas sin ningún cliente: esa tarea necesita un proceso de servidor programado. No cambia la privacidad de votos de las salas.
- Pruebas verificadas con Node 24: `node --test tests/mantenimiento.test.mjs` (simulador de Firebase, sin acceder a la base real). Ejecutar nuevamente tras cualquier modificación.
- **Despliegue:** primero prueba los cambios en una rama separada; no cambies preguntas ni reglas durante partidas. El cliente tiene compatibilidad con las reglas anteriores para presencia. Antes de publicar las reglas propuestas, guarda las reglas actuales y valídalas en el emulador oficial o entorno de pruebas de Firebase. Después publica cliente y reglas en conjunto, y pide a todos recargar. No hay migración de los JSON ni de `config.js`. Las reglas no se despliegan automáticamente al subirlas a GitHub Pages.
- Pendientes de validación fuera del simulador: Firebase real con varios teléfonos, reconexión en redes inestables, medición de rendimiento móvil y reglas en el emulador.
