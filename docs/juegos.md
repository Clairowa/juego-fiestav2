# Juegos y dinámicas de Fiesta Party

[Volver al README](../README.md)

## Modos disponibles

| Juego | En línea | Un solo celular |
|---|---|---|
| ¿Quién es más probable? | Sí | Sí |
| Yo nunca nunca | Sí | Sí |
| Verdad o reto | Sí | Sí |
| A o B | Sí | Sí |
| Fiesta Cards | Sí (2–8) | No |

En **Un solo celular**, toca un retrato en **¿Quiénes juegan?** para dejar a esa persona en pausa o volver a incluirla. Por ejemplo, si hay 15 personas guardadas y eligen El impostor, pueden dejar a 3 en pausa y jugar con 12. **Mezclar** cambia el orden de quienes juegan. Al volver desde los ajustes se conserva la selección. Al elegir un juego desde el catálogo se incluye de nuevo a todo el grupo.

En **Editar**, toca un personaje para cambiarlo o corrige el nombre en su casilla. **Guardar cambios** actualiza la lista del celular. **Cancelar** descarta también las bajas y el reinicio de la lista.

En las tres votaciones con reloj, toca el recuento debajo de Confirmar para ver quién respondió. A partir de cinco personas aparece plegado y se abre al votar. El indicador de envío espera la confirmación de la sala. La lista muestra el estado de cada persona y mantiene su elección oculta en la interfaz.

Si pierdes conexión durante una votación, puedes volver y responder mientras siga abierto el plazo. Se mantiene el reloj de la pregunta. Si ya estabas sin conexión al empezar la ronda, el grupo puede terminar antes de que vuelvas.

### Juegos de mesa

| Juego | Personas | Mecánica |
|---|---|---|
| El impostor | 3–12 | Una segunda vuelta requiere mayoría estricta. Sin autovoto. Segundo empate a favor del impostor. Clásico, Camuflado, Doble desde seis y sorpresa opcional del 10 %. |
| Bomba de palabras | 2–15 | Dos vidas, 20–45 segundos ocultos, categorías, letra sorpresa y orden caótico. |
| ¿Cuánto me conoces? | 2–15 | Preguntas (2–15) o ¿De quién es? (3–15). Adivina una elección o la autoría de una respuesta. Pasar es voluntario. |
| Palabra prohibida | 4–14 | Dos turnos de 45 segundos por equipo con cinco prohibidas y dos pases. Quien explica registra los aciertos y las infracciones. |
| Charadas | 2–15 | Actúa sin hablar durante 30, 60 o 90 segundos. Un punto por acierto. Desde cuatro personas se puede jugar en dos equipos con el mismo número de turnos. |
| Dibuja y adivina | 2–15 | Elige una de tres palabras y dibújala sin letras ni números. Los demás escriben en el chat y el juego valida las respuestas. Máximo 80 trazos por dibujo. |
| ¿Quién soy? | 2–15 | Una identidad por persona, al azar o escrita por otra. Tienes 60 segundos para adivinar con preguntas de sí o no. Un acierto vale un punto. |
| El sospechoso | 4–15 | Los testigos dan pistas. Los detectives, incluido el sospechoso, intentan identificarlo. Sumen aciertos por caso y cierren cuando quieran. |
| Paranoia | 3–15 | Elige a alguien en secreto. Cara revela la pregunta, sello la oculta. Una vuelta, un comodín por persona y sin puntos. |
| Fiesta Casino | 2–8 | Empieza con 1 000 fichas ficticias. Elige las mesas o juega las cinco en orden. Gana el saldo más alto. |

### El sospechoso, Paranoia y Fiesta Casino

Los tres admiten un celular y salas en línea. En local, entreguen el teléfono antes de pulsar **Ver en privado**. En línea el anfitrión coordina el motor privado y cada invitado recibe su vista mediante el bloque existente `mesa`. Tras 30 segundos de desconexión se omiten decisiones pendientes, se planta una mano de blackjack ya repartida o el anfitrión recibe el control de una pantalla común. Una tirada iniciada sigue su reloj. No se hacen apuestas nuevas por nadie.

- **El sospechoso** reparte entre dos y cuatro testigos. Los demás investigan sin saber si son el sospechoso. En Clásico las pistas son libres. En Expediente cada testigo recibe un tema de Normal o Picante. En Falso testimonio uno inventa una pista o pasa. Los detectives suman un punto por identificar al sospechoso (se permite el autovoto) y otro por identificar la pista falsa o acertar que se omitió. Se sortean hasta dos preguntas para la defensa opcional en voz alta. El sospechoso suma un punto por autor que reconoce. Las pistas son anónimas hasta esa fase. Si nadie declara, se cierra sin puntos.
- **Paranoia** permite pasar en lugar de elegir o lanzar. El comodín repite antes de mostrar el texto, con segundo resultado definitivo. Sin filtro mezcla el buzón con el mazo seleccionado. Pueden sobrar preguntas. El grupo es responsable del nivel de las que redacta. Solo se comparte el recuento final. El mazo +18 requiere aceptación y está separado de Picante.
- **Fiesta Casino** usa fichas sin compras ni canje. El campeonato recorre ruleta europea, blackjack simplificado, dados mentirosos, tragamonedas y Todo o nada. En libre se puede repetir mesa. Quien llega a cero recibe 50 al abrir otra mesa. En ruleta, rojo y negro devuelven el doble y cero devuelve 36 veces. En blackjack se paga a la par y la banca se planta con 17. En dados, aumenta la cantidad de dados de una cara o desafía al anterior por 50 fichas. En tragamonedas, dos símbolos iguales devuelven el doble y tres devuelven diez veces. En la última mesa, sol o luna duplica o pierde el saldo completo. También puedes conservarlo.

### Puntos y tiempo de Dibuja y adivina

- Cada jugador dibuja una vez. El resto puede enviar varios intentos. Se ignoran mayúsculas, tildes, artículos iniciales y signos de puntuación. La ñ y la n son distintas.
- El chat muestra los cinco últimos intentos. Si aciertas, los demás ven tu nombre y tus puntos. Solo puedes puntuar una vez por dibujo.
- El primer acierto vale 5 puntos en grupos de hasta 6 personas. En grupos más grandes vale el número de jugadores menos uno. Cada puesto siguiente vale un punto menos. Con 8 jugadores los premios van de 7 a 1. Cuenta el orden de llegada al servidor.
- El dibujante recibe un único premio por el primer acierto. Son 3 puntos antes de los 20 s, 2 antes de los 40 s y 1 después. Puede pasar sin puntos antes del primer acierto.
- El reloj empieza en 60 s y pierde 5 s por acierto. Si quedan entre 5 y 10 s, baja a 5. Si quedan menos, sigue igual. Aparecen pistas a los 40 y 20 s restantes. El turno acaba al acertar todos o al agotarse el tiempo.
- En salas con reglas anteriores aparece «Partida por voz». Allí el dibujante marca el primer acierto del grupo y solo él puntúa.

### Modalidades y salas

El impostor, Bomba de palabras, Palabra prohibida, Charadas y ¿Quién soy? se juegan en un solo celular. ¿Cuánto me conoces? y Dibuja y adivina son exclusivos en línea. Para habilitarlos incorpora los bloques `mesa` e `intentosDibujo` de `firebase/database.rules.json` dentro de `rooms/$code`. El lobby comprueba el permiso. El anfitrión coordina el estado completo y es de confianza. Cada invitado solo lee su pantalla. El relevo del anfitrión transfiere también esa responsabilidad. Si falta alguien en un turno privado, puede volver a la misma sala desde su navegador. Se conserva el turno. El reloj de los juegos cronometrados sigue corriendo.

En **Preguntas**, todos protagonizan una vez. Cada acierto suma un punto. Si el protagonista pasa, nadie puntúa. En línea elige en su dispositivo y confirma la revelación tras las predicciones. Si recarga antes de revelar, pasa esa pregunta.

En **¿De quién es?**, cada participante puede cambiar de consigna una vez o pasar. El orden se mezcla y cada respuesta se muestra por separado. Todos pasan por la votación, incluido el autor para no delatarlo. No se permite elegirse y el voto del autor no puntúa. Cada acierto vale un punto. El autor gana otro si más de la mitad de los demás vota por alguien equivocado. Las abstenciones no son errores. Si no hay respuestas, todos empatan.

En línea el borrador vive en memoria del celular. Al recargar antes de publicarlo hay que reescribirlo o retirarlo. Al publicar, la pantalla del grupo oculta la autoría hasta el recuento, pero el anfitrión puede deducirla en los datos de la mesa. El texto se elimina del estado y de las vistas al cerrar esa votación. Si todos abandonan sin terminar, la sala puede conservar la respuesta ya publicada de la votación en curso. Eviten información sensible.

En Bomba de palabras, el color y los temblores son falsas alarmas independientes del reloj secreto. El anfitrión o quien configure el celular puede desactivar «Consignas al explotar» antes de empezar. Con la opción activa, quien pierde una vida recibe una propuesta breve, incluso en la última explosión. Se puede ignorar sin penalización. En las categorías personalizadas, `[nombre]` se sustituye por un participante y permanece igual hasta la explosión.

En Palabra prohibida, quien configura la partida puede combinar seis temas con Mezclado, Solo peruano o Solo general. Si el mazo se agota, se repite. En una de las dos vueltas, ambos equipos reciben un reto opcional antes de sus 45 segundos. Al final, el equipo que pierde recibe una misión de grupo opcional. En empate no hay misión. Estas dinámicas no cambian la puntuación.

En El impostor se dan pistas en voz alta. En Palabra prohibida solo quien explica ve la carta. En Bomba de palabras el grupo juzga si la respuesta encaja y verifica que no se repita. Los nuevos mazos se editan en `data/content/<id>/mazo.json` y usan Normal o Picante por separado.

Los 13 juegos con mazos de contenido suman **4355 cartas activas**. Fiesta Cards y Fiesta Casino generan sus propias partidas.

En **Paranoia** hay 33 preguntas por combinación de categoría y nivel. En **Expediente** de El sospechoso hay 39 consignas por combinación. En **¿Cuánto me conoces?** las preguntas y las consignas se ordenan por separado. Cada nivel tiene 80 preguntas antes de filtrar por categoría y 35 consignas de ¿De quién es?.

**El impostor**, **Charadas** y **¿Quién soy?** tienen 180 cartas cada uno. **Dibuja y adivina** tiene 210, **Bomba de palabras** tiene 228 y **Palabra prohibida** tiene 272. El reparto procura separar situaciones parecidas incluso cuando las etiquetas son distintas.

Los cuatro juegos de preguntas originales tienen **2628 cartas activas**. Cada columna se reparte por igual entre Amigos, Pareja y Fiesta antes de filtrar por número de jugadores. El juego da prioridad a las cartas nuevas y procura alternar temas.

En partidas de tres o más preguntas, el orden favorece un comienzo ligero y un cierre más atrevido dentro de la intensidad elegida. El juego compara temas y expresiones frecuentes, también en las opciones de A o B. Puede haber coincidencias si quedan pocas cartas. El celular que prepara el mazo recuerda los identificadores vistos. En Verdad o reto la opción que no se eligió sigue disponible para otra partida.

| Juego | Normal | Picante | +18 | Total |
|---|---:|---:|---:|---:|
| ¿Quién es más probable? | 222 | 222 | 162 | 606 |
| Yo nunca nunca | 222 | 222 | 162 | 606 |
| Verdad o reto | 270 | 270 | 270 | 810 |
| A o B | 222 | 222 | 162 | 606 |
| Total | 936 | 936 | 756 | 2628 |

Los niveles se juegan por separado. En Verdad o reto, cada nivel tiene 135 verdades y 135 retos. El nivel +18 es opcional. En local, quien maneja el teléfono confirma la edad y el acuerdo del grupo. En línea, el anfitrión confirma el acuerdo antes de iniciar y cada dispositivo acepta antes de ver cartas. La sala no espera una votación unánime. Es una declaración voluntaria y los JSON de GitHub Pages son públicos. Al volver al lobby desde +18 se restablece Normal.

## Dinámicas opcionales
- En Modos de juego → Eventos y beneficios puedes consultar las sorpresas por juego, las cartas de Juego sucio y los beneficios.
- Los eventos dependen de los resultados, las rachas y las coincidencias en los doce juegos originales. No se repiten y pueden no aparecer. Fiesta Cards sortea sus sorpresas al final a partir del descarte y los recuentos públicos.
- En Yo nunca nunca y A o B, con cuatro o más personas, puede aparecer una encuesta para revelar nombres. Solo se muestran si todos aceptan, incluida la persona implicada. Hay cinco segundos en línea y cinco por persona en un solo celular. Dejar pasar el tiempo protege el secreto. En un solo celular también puedes tocar **Omitir encuesta** mientras votas para cerrarla sin revelar nombres.

- El botón de sonido del inicio activa efectos de cartas, votos, resultados y cuenta atrás. En **Ajustes** puedes probar un efecto y ajustar su volumen. El dispositivo recuerda el nivel aunque silencies el juego. Puedes apagar **Sonido de espera** por separado para conservar solo los efectos.
- En los cuatro juegos de preguntas con al menos dos rondas hay un 40 % de probabilidad de activar Juego sucio para la partida completa. Si se activa, la primera carta llega en la ronda 2 o 3. Con dos rondas llega en la segunda y con una no hay cartas. Una ronda de Verdad o reto incluye un turno por participante. Hay dos destinatarios desde seis personas y uno en grupos más pequeños. El reparto alterna jugadores hasta dar una oportunidad a todos.
- Guarda la carta o elige a otro jugador y confirma para usarla una vez. Las cartas comunes (60 %), épicas (30 %) y legendarias (10 %) duran hasta dos, tres y cuatro rondas incluida la actual. El grupo ve los retratos y la consigna en una pausa. Se puede pasar sin penalización. Los acuerdos son sociales y no modifican votos ni puntos. En `data/content/ruleta.json`, `retos` contiene las cartas y `poderes` los beneficios de eventos. Fiesta Cards queda aparte.
- En un solo celular, el buzón muestra una pantalla de entrega antes de cada mensaje. Si vuelves a la partida con Atrás y Adelante, se conservan el reparto y las cartas jugadas. Una revancha empieza con un reparto nuevo.
- En línea el anfitrión reparte y cada participante lee su buzón. Si la persona elegida se desconecta antes de confirmar, puedes guardar la carta o elegir a otra mientras siga vigente. Con las reglas antiguas solo se comparte la consigna y hay que decir el nombre en voz alta. Con las nuevas se anuncia también el destinatario.

- En ¿Quién es más probable? el anfitrión puede ofrecer 20 segundos de defensa en la primera pregunta y cada tres después, si hay una sola persona ganadora. Se puede avanzar de inmediato.
- En Verdad o reto cada ronda incluye una elección por persona con el grupo conectado al inicio. Se empieza con tres rondas. La partida local admite hasta 15 rondas y la sala en línea limita las rondas completas a un máximo de 100 turnos en total por las reglas de Firebase. Si alguien se desconecta se salta a la siguiente persona disponible. Tras agotar el mazo se baraja de nuevo.
- Los gestos funcionan en el propio celular. Para compartirlos en línea, en Firebase Console → Realtime Database → Reglas, incorpora el bloque `reactions` de `firebase/database.rules.json` dentro de `rooms/$code`, junto a `votes`, y publica. Conserva las demás reglas de producción. En los cuatro juegos de preguntas, el campo icon admite enteros del 0 al 11. Si solo se permiten los índices antiguos, las siete reacciones extra mostrarán un aviso al enviarlas. Solo se guarda el último gesto por jugador con la hora, sin texto libre.

## Fiesta Cards

Solo en línea para 2–8 personas. Se reparten cinco cartas a cada una. Gana quien vacía su mano primero, incluso al cerrar con una especial.

- Si tienes más de cinco cartas y solo algunas se pueden jugar, toca **Jugables** para verlas. **Ver todas** recupera la mano completa.
- Combina color, número o símbolo. Bloqueo salta al siguiente y Giro invierte el sentido. Entre dos, ambas dejan el turno a quien las juega.
- Sin jugada, roba hasta encontrar una opción y conserva el turno. Frente a un robo, acumula cualquier +2, +4 o +5 o acepta el total y pasa.
- Al reciclar los descartes, los ataques gastados pasan a números de su color. La carta central permanece en la mesa. Si faltan cartas se roba lo disponible y se pasa.
- Al vencer los 30 segundos se juega la primera carta válida o se roba. Una desconexión conserva la mano. Si alguien abandona la sala, sus cartas pasan a los descartes. Con una sola persona la partida termina sin ganador.
- La distribución del mazo se edita en `data/content/fiesta-cards/mazo.json`. El anfitrión coordina el modelo completo. Los invitados leen la mesa y su propia mano en `cards/hands`. Se mantienen el relevo y la pantalla activa donde sea compatible.

## Reacciones colectivas
En los cuatro juegos de preguntas la mayoría es más de la mitad de los jugadores conectados. En un solo celular elige una reacción y cada participante toca su nombre. Cada persona cuenta una vez y su elección dura ocho segundos. El progreso se reinicia al cambiar de fase o de participantes. Los mensajes se editan en `data/content/reacciones.json` en orden Normal, Picante y +18. Las animaciones respetan el movimiento reducido y los sonidos usan el control de audio del juego.

## Eventos de resultados

Los 54 eventos de `data/content/eventos.json` tienen condición, probabilidad y una frase por intensidad. La regla habitual es 30 %, 20 %, 10 % o 5 % al cumplir la condición. El traidor tiene 25 % cuando hay un único sí y todos respondieron. Entre dos eventos deben avanzar al menos tres rondas. En Verdad o reto se cuentan vueltas completas y las rachas se basan en elecciones, porque el juego no exige demostrar que se completó el reto. Los desempates son sociales y no cambian el marcador.

En las encuestas, la pantalla solo muestra cuántos han votado. Una negativa, un voto ausente o un fallo al confirmar impiden revelar. En local, quien registró las respuestas ya las conoce. En línea, los votos de la pregunta original siguen siendo técnicamente legibles para los participantes. Ver [reglas de Firebase](../firebase/README.md).

## Resumen de la noche

Cada pestaña conserva en memoria y, si se permite, en `sessionStorage`, un resumen local y otro en línea. Guarda nombres y totales públicos. No guarda cartas, roles, dibujos ni respuestas individuales.

En un solo celular, el resumen aparece también en el catálogo después de la primera partida. Mezclar el orden, cambiar de personaje o descansar conserva los premios. Cada persona aparece al terminar su primera partida y suma solo las que juega. Si se añade, quita o renombra a alguien en la lista, al terminar la siguiente partida empieza otra cuenta.

En línea, cambiar de sala o de integrantes inicia otra cuenta. Si se pierde la conexión durante un final, hay que volver antes de que la sala pase al siguiente juego para que ese dispositivo lo cuente.

Los juegos con ganador suman una victoria a cada integrante del bando o equipo ganador. Si todos empatan, nadie suma. ¿Quién es más probable? acumula votos y Verdad o reto cuenta retos elegidos. Las unanimidades de Yo nunca nunca y A o B requieren que responda todo el grupo. A o B también cuenta empates. La tarjeta compartida muestra hasta tres premios y siempre se revisa antes de enviarla.
