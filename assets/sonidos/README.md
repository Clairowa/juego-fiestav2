# Sonidos de Fiesta Party

Carpeta para efectos breves y frases musicales que acompañen acciones de la partida. Sin música de fondo.

Al añadir el primer archivo de cada tipo, usa `comunes/` para efectos compartidos o el ID del juego en [games.json](../../data/games.json) para los propios. Por ejemplo, `comunes/confirmar.mp3` y `bomba-de-palabras/pase.mp3`.

Los sonidos actuales se generan con Web Audio en [pocket-sound.js](../../js/pocket-sound.js). Subir archivos aquí no los activa. Al integrarlos, reutiliza el control de sonido y carga solo los efectos necesarios para la partida.
