# Firebase de Fiesta Party

**Para actualizar las reglas en la consola solo necesitas [database.rules.json](database.rules.json).** El resto de esta carpeta sirve para administrar, probar y medir. Subirla a GitHub no despliega cambios en Firebase.

Desde 19.9.0, publica las reglas con `rooms/$code/intentosDibujo` para activar el chat de **Dibuja y adivina**. Empieza una partida nueva después de publicar. Con las reglas anteriores la sala sigue usando el modo por voz.

Cada participante conectado que adivina escribe un intento de hasta 40 caracteres en su propio espacio. Las reglas comprueban la partida, el dibujante, la hora del servidor y la vigencia del dibujo. El anfitrión de confianza procesa los intentos y los retira al actualizar la mesa. Solo comparte los últimos cinco mensajes del turno y sustituye las respuestas acertadas por los puntos. La galería conserva los dibujos sin el chat.

En 19.7.0, publica las reglas de `hazanas` para compartir a quién va dirigida cada carta de Juego sucio. El nuevo formato incluye el código asignado y el identificador de otro jugador conectado. Las reglas anteriores permiten anunciar solo la carta y elegir en voz alta.

Para compartir gestos en la sala de espera desde la versión 17.1.0, publica las reglas con el bloque `gestosSala`. Cada participante conectado puede enviar su propio gesto una vez por segundo mientras espera. Sin ese permiso, el gesto solo se ve en su dispositivo.

## 1. Reglas de Realtime Database

1. En Firebase Console, abre el proyecto **fiesta-grupito** y entra en **Realtime Database → Reglas**. Guarda una copia de las reglas actuales fuera del repositorio.
2. Compara la copia con [el JSON sin formato](https://raw.githubusercontent.com/Clairowa/juego-fiestav2/main/firebase/database.rules.json). Si hiciste cambios solo en la consola, intégralos antes de publicar. El archivo del repositorio contiene las reglas completas.
3. Pega el JSON en **Reglas** y pulsa **Publicar**. Prueba crear una sala, entrar con otro dispositivo, votar y volver a conectarte. Si algo falla, restaura la copia.

Las reglas limitan la lectura de la lista de jugadores durante la partida a miembros y anfitrión. En el lobby, los usuarios autenticados con el código aún necesitan leer esa lista para entrar. Se validan las fechas de creación, ingreso y desconexión, y se rechazan votos de usuarios desconectados o fuera del plazo. Verdad o reto mantiene sus turnos sin límite de voto.

Los códigos siguen teniendo cuatro letras. Los miembros aún pueden leer votos antes de la revelación. El anfitrión coordina el estado privado. Esta actualización no activa App Check.

## 2. Limpieza diaria de salas

**Pegar las reglas no activa la limpieza.** La función programada necesita el plan Blaze, Cloud Scheduler, las API de Cloud Functions y una cuenta de ejecución autorizada para leer y escribir en Realtime Database. Puede generar costes de programación, ejecución y descarga, incluso en simulación. No incluyas credenciales en el repositorio.

La función usa el proyecto y la base indicados en [functions/index.js](functions/index.js). Una vez al día revisa las claves y la presencia. Solo considera salas creadas hace al menos 24 horas, con todos los jugadores desconectados desde hace al menos 24 horas y sin temporizadores recientes. Si faltan fechas de presencia o son incoherentes, conserva la sala. También contempla lobbies antiguos sin jugadores que solo tengan metadatos. No borra salas donde alguien sigue marcado en línea. Un cambio entre la última lectura y el borrado invalida la operación mediante ETag.

Usa Node.js 22 y la CLI de Firebase. Ejecuta desde la raíz del repositorio:

```sh
cd firebase
npm ci --prefix functions
firebase login
firebase deploy --only functions:mantenimiento --project fiesta-grupito
```

En el primer despliegue deja `BORRAR_SALAS_ABANDONADAS=false` en `firebase/functions/.env.fiesta-grupito` o conserva su valor predeterminado. Consulta los registros tras una ejecución con `firebase functions:log --only limpiarSalas --project fiesta-grupito`. Solo se registran totales, sin nombres ni códigos de sala.

Para habilitar el **borrado permanente**, revisa las candidatas y haz una copia de seguridad de la base. Establece `BORRAR_SALAS_ABANDONADAS=true` en ese mismo archivo local y repite el despliegue de funciones. Vuelve a `false` y despliega para suspender los borrados. El archivo de entorno está excluido de Git. Si se interrumpe una ejecución, revisa los registros antes de reintentar.

## 3. Consumo de producción

Ejecuta `node consumo.mjs` desde esta carpeta en Google Cloud Shell, con la cuenta autorizada en gcloud, la API de Cloud Monitoring habilitada y permiso de lectura de métricas sobre el proyecto. Consulta las últimas 24 horas con un margen de cinco minutos. No lee salas ni modifica la base.

- `bytesSalida` incluye protocolo y cifrado. `bytesContenido` es parte de ese total. No los sumes.
- Los picos indican conexiones simultáneas y almacenamiento máximo observado. Un valor `null` indica falta de muestras.
- Son cifras de toda la instancia, no de un jugador ni de una partida. Para costes consulta Facturación en Google Cloud.

## 4. Prueba en un celular de gama baja

Con el teléfono desenchufado, usa Chrome con depuración remota inalámbrica. Abre Fiesta Party en el teléfono y selecciona su pestaña en las herramientas de desarrollo del PC. Desde la consola de esa pestaña ejecuta:

```js
const finalizarMedicion = await (await import("./firebase/medir-movil.js")).medir()
```

Juega unos 20 minutos sin recargar ni cambiar el brillo. Ejecuta `finalizarMedicion()` en la misma pestaña. Repite con otra modalidad. Anota modelo, navegador, duración, cantidad de jugadores y tipo de conexión.

La herramienta es opcional y local. Informa tareas de más de 50 ms, transferencias HTTP visibles durante la prueba y variación en puntos de batería del dispositivo completo cuando el navegador la expone. Si se conecta el cargador o falta compatibilidad, la batería figura como `null`. El tráfico HTTP no incluye los mensajes WebSocket de Firebase, descargas anteriores ni todos los recursos externos. Para medir el tráfico total de Chrome, compara los contadores de datos del sistema antes y después, cerrando las demás pestañas. No atribuyas todo el consumo del dispositivo al juego.

## 5. Validación local

Con la CLI de Firebase, Java y Node.js 22 o posterior, desde esta carpeta:

```sh
firebase emulators:exec --only database --project demo-fiesta-pruebas "node --test pruebas.mjs"
```

Las pruebas solo aceptan un emulador en 127.0.0.1. Reemplazan las salas de prueba en el espacio `demo-fiesta-pruebas`. Comprueban permisos, plazos, reconexión concurrente, simulación y borrado. La prueba de métricas usa datos ficticios.

## Encuestas de eventos desde 16.0.0

Publica `database.rules.json` en Realtime Database. El bloque nuevo es `rooms/$code/consultas/$fin`. El anfitrión inicia un único plazo de cinco segundos con hora del servidor. Cada participante escribe su marcador una vez. Una negativa agrega un veto compartido sin autor en esa misma operación. El veto no tiene permiso de lectura. Los clientes comprueban que todos hayan participado y esperan a que el servidor acepte el cierre sin veto. Los datos de consulta permanecen hasta eliminar la sala. Con reglas anteriores no se puede confirmar y la interfaz conserva el secreto.

La encuesta controla la revelación en pantalla. Los votos de la pregunta original se sincronizan por `votes`, que ya es legible por los miembros de la sala. No se garantiza anonimato frente a un participante que inspeccione esos datos.
