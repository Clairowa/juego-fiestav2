# Fiesta Party — v14.1.0

Juego de fiesta entre amigos en español, para teléfono y escritorio. HTML, CSS y módulos JavaScript sin frameworks; GitHub Pages y Firebase Realtime Database.

## Modos disponibles

| Juego | En línea | Un solo celular |
|---|---|---|
| ¿Quién es más probable? | Sí | Sí |
| Yo nunca nunca | Sí | Sí |
| Verdad o reto | Sí | Sí |
| A o B | Sí | Sí |
| Fiesta Cards | Sí (2–8) | No |

### Cuatro juegos nuevos

| Juego | Personas | Mecánica |
|---|---|---|
| El impostor | 3–12 | Una segunda vuelta requiere mayoría estricta. Sin autovoto. Segundo empate a favor del impostor. Clásico, Camuflado, Doble desde seis y sorpresa opcional del 10 %. |
| Bomba de palabras | 2–15 | Dos vidas, 20–45 segundos ocultos, categorías, letra sorpresa y orden caótico. |
| ¿Cuánto me conoces? | 2–15 | Una vuelta equitativa, respuestas privadas y un punto por acierto. Pasar es voluntario. |
| Palabra prohibida | 4–14 | Dos turnos de 45 segundos por equipo con cinco prohibidas y dos pases. Quien explica registra los aciertos y las infracciones. |

Los cuatro se pueden jugar en un celular. Para habilitarlos en línea incorpora el bloque `mesa` de `firebase/database.rules.json` dentro de `rooms/$code`. El lobby comprueba el permiso. El anfitrión coordina el estado completo y es de confianza. Cada invitado solo lee su pantalla. El relevo del anfitrión transfiere también esa responsabilidad. Si falta alguien en un turno privado, puede volver a la misma sala desde su navegador. Se conserva el turno. El reloj de los juegos cronometrados sigue corriendo.

En El impostor se escriben las pistas en línea. En Palabra prohibida se pueden escribir o decir por llamada. En Bomba de palabras el grupo juzga si la respuesta encaja y en local verifica que no se repita. Los nuevos mazos se editan en `data/content/<id>/mazo.json` y usan Normal o Picante por separado.

Los cuatro juegos de preguntas tienen **1038 ítems activos**. Hay 948 de Normal (1) y Picante (2), más 45 retos y 45 preguntas opcionales para adultos (3). Las categorías son Amigos, Pareja y Fiesta.

En Verdad o reto, «Retos +18» empareja retos exclusivos con verdades de Picante. En local, quien maneja el teléfono confirma la edad y el acuerdo del grupo. En línea, el anfitrión confirma el acuerdo antes de iniciar y cada dispositivo acepta antes de ver cartas. La sala no espera una votación unánime. Es una declaración voluntaria y los JSON de GitHub Pages son públicos. Al volver al lobby desde +18 se restablece Normal.

## Dinámicas opcionales

- El botón de sonido del inicio activa efectos de cartas, votos, resultados, ruleta y cuenta atrás. La preferencia queda guardada en el dispositivo.
- En los cuatro juegos de preguntas la primera ruleta llega en la ronda 2 o 3. Con dos rondas llega en la segunda y con una no hay misiones. Una ronda de Verdad o reto incluye un turno por participante. Hay dos destinatarios desde seis personas y uno en grupos más pequeños. El reparto alterna jugadores hasta dar una oportunidad a todos.
- Al girar se descubre la recompensa antes de aceptar. Común (60 %), épica (30 %) y legendaria (10 %) duran dos, tres y cuatro rondas incluida la actual, como máximo hasta terminar la partida. Los poderes son acuerdos sociales voluntarios y no modifican votos ni puntos. Las misiones se editan en `data/content/ruleta.json`. Fiesta Cards conserva su sistema anterior.
- En local todos pasan por una pantalla privada y los demás reciben distracciones. Se confía en que cada uno abra solo su mensaje. En línea el anfitrión reparte al inicio. Cada cuenta puede leer solo su buzón. Las decisiones se guardan en la pestaña. Los logros se anuncian a todos, con la misión y la recompensa. Cada aviso espera a que pulses «Listo» y queda en el historial de poderes. El reloj de la partida sigue corriendo. Para habilitarlo, publica los bloques `secretos` y `hazanas` de `firebase/database.rules.json` bajo `rooms/$code` en Realtime Database. Sin esos permisos se puede seguir jugando sin ruleta en línea.
- En ¿Quién es más probable? el anfitrión puede ofrecer 20 segundos de defensa en la primera pregunta y cada tres después, si hay una sola persona ganadora. Se puede avanzar de inmediato.
- En Verdad o reto cada ronda incluye una elección por persona con el grupo conectado al inicio. Se empieza con tres rondas. La partida local admite hasta 15 rondas y la sala en línea limita las rondas completas a un máximo de 100 turnos en total por las reglas de Firebase. Si alguien se desconecta se salta a la siguiente persona disponible. Tras agotar el mazo se baraja de nuevo.
- Los gestos funcionan en el propio celular. Para compartirlos en línea, en Firebase Console → Realtime Database → Reglas, incorpora el bloque `reactions` de `firebase/database.rules.json` dentro de `rooms/$code`, junto a `votes`, y publica. Conserva las demás reglas de producción. En los cuatro juegos de preguntas, el campo icon admite enteros del 0 al 11. Si solo se permiten los índices antiguos, las siete reacciones extra mostrarán un aviso al enviarlas. Solo se guarda el último gesto por jugador con la hora, sin texto libre.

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

El simulador admite otra cantidad de partidas con `npm run simular -- 5000`. Comprueba las tres modalidades, grupos de 2 a 8 personas, vidas válidas y final con dos victorias. Los tiempos simulados dependen del ritmo de respuesta.

## Publicar una actualización

1. Haz una copia/release de la versión estable.
2. Modifica los archivos necesarios.
3. Cambia la versión en `package.json` y ejecuta `npm run versionar` para sincronizar todos los `?v=` locales, incluidas importaciones dinámicas.
4. Ejecuta `npm run check`.
5. Sube todos los archivos modificados en un único commit (GitHub Desktop o Git recomendado). Si hay cambios a las reglas, publícalas por separado en Firebase.
6. GitHub Actions comprobará versiones, contenido, sintaxis y pruebas. Consulta Actions si falla. Espera el despliegue de Pages; todos deben recargar antes de entrar a una sala nueva.
7. No mezcles archivos de releases distintas. La versión unificada reduce el caché incoherente; no fuerza la actualización de pestañas antiguas.

## Fiesta Cards

Solo en línea para 2–8 personas. Todos empiezan con tres vidas. Al tocar el mazo se revela una prueba en todos los dispositivos. El anfitrión procesa los comandos, guarda el mazo privado y comparte los resultados. El reloj usa el desfase de Firebase. El tiempo de respuesta incluye latencia, así que las pruebas rápidas son para grupos de confianza.

- Dinamismo está apagado inicialmente. Añade retos presenciales que se pueden pasar. Los textos se editan en `data/content/fiesta-cards/mazo.json`.
- Normal no incluye shots. En Fiesta y +18 son opcionales y pueden ser sin alcohol. En +18 se cancelará la partida si alguien rechaza o no acepta en 30 segundos.
- Con cero vidas puedes votar y revivir una vez al superar al resto en una prueba de habilidad antes de la final.
- Si quedan dos personas se activa el duelo al mejor de tres. Si la partida comienza con dos, se activa cuando alguna llegue a una vida. Al alcanzar ocho minutos, 32 cartas o el fin del mazo, se seleccionan los dos con más vidas y se sortean empates. La duración depende del ritmo y tamaño del grupo.
- Se reutilizan las rutas de Firebase de Fiesta Cards. Los campos de manos de versiones viejas ya no se utilizan. Recarga todos los dispositivos y crea una sala nueva. Se mantienen el relevo del anfitrión y la petición de pantalla activa donde esté disponible.

## Seguridad y mantenimiento pendiente

Los códigos siguen siendo de cuatro letras. Los votos son legibles para miembros de la sala, incluso antes de la revelación. No se ha añadido App Check ni restricciones API porque requieren configuración y verificación con el proyecto real. Tampoco se eliminan salas abandonadas automáticamente: hacerlo bien requiere comprobar tiempo de inactividad y evitar borrar salas durante reconexiones.

Se planifica una migración independiente de códigos, permisos, validación en emulador y limpieza de salas. El nivel 3 se reserva para los retos opcionales de adultos.

Consulta CHANGELOG.md para los cambios recientes.

### Reacciones colectivas
En los cuatro juegos de preguntas la mayoría es más de la mitad de los jugadores conectados. En un solo celular elige una reacción y cada participante toca su nombre. Cada persona cuenta una vez y su elección dura ocho segundos. El progreso se reinicia al cambiar de fase o de participantes. Los mensajes se editan en `data/content/reacciones.json` en orden Normal, Picante y +18. Las animaciones respetan el movimiento reducido y los sonidos usan el control de audio del juego.
