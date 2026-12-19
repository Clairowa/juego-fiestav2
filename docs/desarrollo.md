# Desarrollo de Fiesta Party

[Volver al README](../README.md)

## Desarrollar sin perder fluidez

- Reutiliza las funciones comunes de `js/` y mantén las reglas de cada juego en `games/`. Conserva HTML, CSS y JavaScript modular sin frameworks.
- Registra cada juego y su guía en `data/games.json`. Edita las cartas en `data/content/` con IDs estables. Respeta los filtros de grupo, categoría e intensidad y mantén +18 como opción explícita.
- Carga los recursos de cada pantalla al abrirla. Al repetir o salir, cancela sus relojes, efectos y suscripciones. Evita reconstruir elementos que siguen iguales.
- Usa `css/party.css` para el tema y los controles compartidos. Reserva `css/partida.css` para las partidas y su preparación. La sala y la guía deben funcionar antes de que se cargue esa hoja.
- Antes de publicar, comprueba la carga inicial, varias partidas seguidas, la navegación atrás y la reconexión. Prueba también los otros modos que usen los módulos modificados.

## Ejecutar y publicar

1. Desde la raíz, ejecuta `python -m http.server 8000` y abre [localhost](http://localhost:8000).
2. Con Node.js 24, ejecuta `npm run check` para validar contenido y versiones, correr las pruebas y simular Fiesta Cards.
3. Para publicar, cambia la versión en `package.json` y añade al inicio de [CHANGELOG.md](../CHANGELOG.md) una sección con dos a cuatro viñetas breves. Ejecuta `npm run versionar` para sincronizar los recursos y el resumen al final del README.
4. Repite `npm run check`, sube los cambios juntos y verifica las pruebas y el despliegue de GitHub Pages.

## Salas en línea

Configura la autenticación anónima y Realtime Database en Firebase. Conserva `config.js` y publica las [reglas](../firebase/database.rules.json) por separado cuando cambien. GitHub Pages solo publica la web.

Usa las salas con personas de confianza. Los miembros pueden leer votos antes de la revelación y el anfitrión coordina los datos privados de los juegos de mesa. Las salas abandonadas aún no se eliminan automáticamente.

## Comprobar el rendimiento

- Con la caché vacía, abre el perfil y comprueba en Red que se descargan las dos fuentes WOFF2. El menú y el modo local funcionan sin cargar Firebase. Compara capturas con el movimiento reducido activado.
- Para reproducir la prueba de grupo, usa el emulador de Realtime Database con las reglas del repositorio y 15 sesiones independientes. En A o B, desconecta a un invitado antes de confirmar su voto. Reparte ocho votos para A y siete para B. Debe haber 14 votos en el servidor hasta que el invitado vuelva a conectarse dentro de los 25 segundos. Comprueba que los 15 clientes muestran 53 % y 47 %.
- Para revisar una conexión lenta, limita la descarga a 1 Mbps con 300 ms de latencia. Abre Modos, vuelve al menú y empieza una partida local. Comprueba que la pantalla anterior no reaparece cuando termina una descarga.
- Para comparar sesiones largas, repite una partida local y mide nodos, escuchas y memoria siempre en la misma pantalla tras la recolección de basura. Registra el dispositivo, navegador y número de repeticiones.
