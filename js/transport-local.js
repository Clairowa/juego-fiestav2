// Transporte de un solo celular (Etapa 6): todo el estado de la partida vive en memoria. No usa Firebase.
// Un transporte entrega "fotos" del estado (ver transport-online.js) y recibe las acciones del juego.
export function crearTransporteLocal({ items, jugadores }) {
  let lista = items, q = 0, fase = "pregunta", respuestas = {}, historial = [];
  const escuchas = new Set();
  const foto = () => ({
    modalidad: "local", fase, q, total: lista.length, item: lista[q], finaliza: null, ahora: Date.now,
    jugadores: jugadores.map(j => ({ id: j.id, name: j.nombre, personaje: j.personaje, online: true })),
    yo: null, esAnfitrion: true, respuestas, historial
  });
  const emitir = () => escuchas.forEach(f => f(foto()));
  return {
    modalidad: "local",
    foto,
    suscribir(f) { escuchas.add(f); f(foto()); return () => escuchas.delete(f); },
    // En un solo celular quien lo tiene anota lo que votó el grupo: es una única respuesta ("grupo") y pasa directo a resultados.
    responder(resp) { if (fase !== "pregunta") return; respuestas = { grupo: resp }; fase = "resultados"; emitir(); },
    revelar() {},
    siguiente() {
      if (fase !== "resultados") return;
      historial = [...historial, { q, item: lista[q], respuestas }]; respuestas = {};
      if (q + 1 >= lista.length) fase = "final"; else { q++; fase = "pregunta"; }
      emitir();
    },
    reiniciar(nuevos) { lista = nuevos; q = 0; fase = "pregunta"; respuestas = {}; historial = []; emitir(); }
  };
}
