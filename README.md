# Fiesta Party — v12.4.1

Juego de fiesta entre amigos en español, para teléfono y escritorio. HTML, CSS y módulos JavaScript sin frameworks; GitHub Pages y Firebase Realtime Database.

## Modos disponibles

| Juego | En línea | Un solo celular |
|---|---|---|
| ¿Quién es más probable? | Sí | Sí |
| Yo nunca nunca | Sí | Sí |
| Verdad o reto | Sí | Sí |
| A o B | Sí | Sí |
| Fiesta Cards | Sí (2–8) | No |

El impostor, Bomba de palabras, ¿Cuánto me conoces? y Palabra prohibida permanecen en Próximamente.

Los cuatro juegos de preguntas tienen **993 ítems activos**. Hay 948 de Normal (1) y Picante (2), más 45 retos opcionales para adultos (3). Las categorías son Amigos, Pareja y Fiesta.

En Verdad o reto, «Retos +18» empareja retos exclusivos con verdades de Picante. En local, quien maneja el teléfono confirma la edad y el acuerdo del grupo. En línea, el anfitrión confirma el acuerdo antes de iniciar y cada dispositivo acepta antes de ver cartas. La sala no espera una votación unánime. Es una declaración voluntaria y los JSON de GitHub Pages son públicos. Al volver al lobby desde +18 se restablece Normal.

## Dinámicas opcionales

- El botón de sonido del inicio activa efectos de cartas, votos, resultados, ruleta y cuenta atrás. La preferencia queda guardada en el dispositivo.
- En los cinco juegos, toca Misión. En local elige el nombre y pasa el teléfono antes de revelar. Pulsa Ocultar antes de devolverlo. Cada jugador en línea recibe una misión en su navegador. No se envían misiones ni se suman puntos. Se editan en `data/content/misiones.json`.
- En ¿Quién es más probable? el anfitrión puede ofrecer 20 segundos de defensa en la primera pregunta y cada tres después, si hay una sola persona ganadora. Se puede avanzar de inmediato.
- En Verdad o reto cada ronda incluye una elección por persona con el grupo conectado al inicio. Se empieza con tres rondas. La partida local admite hasta 15 rondas y la sala en línea limita las rondas completas a un máximo de 100 turnos en total por las reglas de Firebase. Si alguien se desconecta se salta a la siguiente persona disponible. Tras agotar el mazo se baraja de nuevo.
- Los gestos funcionan en el propio celular. Para compartirlos en línea, en Firebase Console → Realtime Database → Reglas, incorpora el bloque `reactions` de `firebase/database.rules.json` dentro de `rooms/$code`, junto a `votes`, y publica. Conserva las demás reglas de producción. Sin ese permiso se indica que las reacciones son locales. Solo se guarda el último gesto por jugador con la hora, sin texto libre.

## Estructura

- `index.html`: entrada y hojas de estilo.
- `js/`: perfil, personajes, menús, lobby, pantallas y transportes.
- `games/`: reglas de cada juego.
- `data/`: catálogo, personajes, ajustes y preguntas JSON.
- `css/`, `assets/`: diseño y recursos.
- `config.js`: configuración Firebase web, conservar al actualizar.
- `firebase/database.rules.json`: reglas RTDB, se publican en Firebase Console; GitHub Pages no las publica.
- `tests/`, `tools/`, `.github/workflows/pruebas.yml`: validación y regresiones, no forman parte de la interfaz.

## Ejecutar y probar

Usa Live Server o `python -m http.server 8000` y abre http://localhost:8000. No abras index.html con doble clic. Para salas reales se necesita Firebase Authentication anónimo y Realtime Database configurados.

Node.js 24, sin dependencias externas de npm:

```sh
npm run validar
npm test
npm run simular
npm run check
```

El simulador de cartas admite un número de partidas: `npm run simular -- 5000`. Usa semillas reproducibles, ambas modalidades, 2–8 jugadores y comprueba conservación de las 80 cartas tras cada acción. Las pruebas online emplean un Firebase simulado; las reglas no se han validado todavía en el emulador oficial. Las ventanas se prueban con DOM simulado, no son capturas de navegador.

## Publicar una actualización

1. Haz una copia/release de la versión estable.
2. Modifica los archivos necesarios.
3. Cambia la versión en `package.json` y ejecuta `npm run versionar` para sincronizar todos los `?v=` locales, incluidas importaciones dinámicas.
4. Ejecuta `npm run check`.
5. Sube todos los archivos modificados en un único commit (GitHub Desktop o Git recomendado). Si hay cambios a las reglas, publícalas por separado en Firebase.
6. GitHub Actions comprobará versiones, contenido, sintaxis y pruebas. Consulta Actions si falla. Espera el despliegue de Pages; todos deben recargar antes de entrar a una sala nueva.
7. No mezcles archivos de releases distintas. La versión unificada reduce el caché incoherente; no fuerza la actualización de pestañas antiguas.

## Fiesta Cards

- Solo online, 2–8 jugadores, mano inicial de cinco cartas y 80 cartas por modo.
- Normal: atacar produce robo de cartas. Fiesta: fichas virtuales; cada tres provocan el robo de una carta.
- Una pila central, familias o número consecutivo; las especiales activan ataques, defensas o acciones.
- Ruleta: resultado elegido por el anfitrión y publicado una sola vez; todos ven el giro de 3,6 s. Luego empieza la defensa de 8 s (no se consume durante la animación).
- Elección de rivales, regalos, duelo, dado y defensas en ventanas emergentes.
- El anfitrión solicita pantalla activa (Wake Lock) mientras juega si el navegador lo admite. Si no, aparece aviso. No garantiza que el juego siga funcionando si cambia de aplicación o se pierde la conexión.
- El anfitrión coordina la baraja completa y las revisiones. Cada invitado recibe su mano mediante una ruta privada en RTDB. Es un juego entre amigos de confianza, no un sistema competitivo a prueba de trampas del anfitrión.
- Todas las personas deben usar la misma versión y crear una sala nueva; v12.3 introduce la fase roulette.
- El reloj de la sala y el relevo toleran parte de las desconexiones, pero están pendientes las pruebas reales con móviles, pestañas suspendidas y redes intermitentes.

## Seguridad y mantenimiento pendiente

Los códigos siguen siendo de cuatro letras. Los votos son legibles para miembros de la sala, incluso antes de la revelación. No se ha añadido App Check ni restricciones API porque requieren configuración y verificación con el proyecto real. Tampoco se eliminan salas abandonadas automáticamente: hacerlo bien requiere comprobar tiempo de inactividad y evitar borrar salas durante reconexiones.

Se planifica una migración independiente de códigos, permisos, validación en emulador y limpieza de salas. El nivel 3 se reserva para los retos opcionales de adultos.

Consulta CHANGELOG.md para los cambios recientes.
