# Sonidos de Fiesta Party

Carpeta para efectos breves y frases musicales que acompañen acciones de la partida. Sin música de fondo.

Al añadir el primer archivo de cada tipo, usa `comunes/` para efectos compartidos o el ID del juego en [games.json](../../data/games.json) para los propios. Por ejemplo, `comunes/confirmar.mp3` y `bomba-de-palabras/pase.mp3`.

Los sonidos actuales se generan con Web Audio en [pocket-sound.js](../../js/pocket-sound.js). Subir archivos aquí no los activa. Al integrarlos, reutiliza el control de sonido y carga solo los efectos necesarios para la partida.

Desde la versión 18.6.0, los efectos de papel, lápiz y percusión comparten un búfer de ruido generado al primer uso. Los motivos y efectos se definen en `sonidos` y `efectos` dentro del módulo de audio. Para añadir un efecto de juego, llama a `window.fiestaSound?.play(nombre)` al cambiar de estado. Evita reproducirlo al repintar el mismo estado o al recibir datos privados.

El sonido de espera usa frases breves con pausas. Llama a `window.fiestaSound?.esperar?.(activo)` al cambiar el turno o confirmar una respuesta. La primera frase empieza después de 2,6 s. Las actualizaciones de la misma espera conservan un solo temporizador. El reloj de la partida y los roles secretos no intervienen en el ritmo. Se puede desactivar en Ajustes independientemente de los demás efectos.
