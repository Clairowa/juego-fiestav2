// Transporte de un solo celular (Etapa 6): todo el estado de la partida vive en memoria. No usa Firebase.
// Un transporte entrega "fotos" del estado (ver transport-online.js) y recibe las acciones del juego.
export function crearTransporteLocal({ items, jugadores, juego }) {
  let semilla = Math.random(), defensa = null, lista = items, q = 0, fase = "pregunta", respuestas = {}, historial = [], salvavidas = {};
  const turnos = juego?.tipoRespuesta === "turno";
  const total = () => turnos ? lista.length / 2 : lista.length;
  const pareja = () => lista.slice(q*2,q*2+2);
  const turno = (i = q) => jugadores[i % jugadores.length]?.id;
  const limite = () => total()>10 ? 2 : 1;
  const usos = () => Object.values(salvavidas[turno()] || {});
  const dado = () => usos().find(u=>u.q===q)?.dado || null;
  const escuchas = new Set();
  const foto = () => ({
    modalidad: "local", semilla, ultimoShot: !!dado() && usos().length === limite(), fase, q, total: total(), item: turnos ? juego.elegir(respuestas, pareja()) : lista[q], ...(turnos ? { pareja: pareja(), turno: turno(), siguiente: fase === "resultados" && q + 1 < total() ? turno(q+1) : null, salvavidas: limite()-usos().length, dado: dado() } : {}), defensa, finaliza: null, ahora: Date.now,
    jugadores: jugadores.map(j => ({ id: j.id, name: j.nombre, personaje: j.personaje, online: true })),
    yo: null, esAnfitrion: true, respuestas, historial
  });
  const emitir = () => escuchas.forEach(f => f(foto()));
  return {
    modalidad: "local",
    foto,
    suscribir(f) { escuchas.add(f); f(foto()); return () => escuchas.delete(f); },
    // En un solo celular quien lo tiene anota lo que votó el grupo: es una única respuesta ("grupo") y pasa directo a resultados.
    responder(resp, qEsperada = q) { if (fase !== "pregunta") return; if (juego?.tipoRespuesta === "eleccion" && (qEsperada !== q || !juego.validar(resp, foto()))) return; if (turnos && (dado() || Object.keys(respuestas).length || !juego.validar(resp,foto()))) return; respuestas = { grupo: juego?.tipoRespuesta === "eleccion" ? { ...resp } : resp }; if (!turnos || resp === "pass") fase = "resultados"; emitir(); },
    salvavidas(qEsperada) {
      if (!turnos || fase !== "pregunta" || q !== qEsperada || dado() || usos().length >= limite()) return;
      (salvavidas[turno()] ||= {})[usos().length+1] = {q, dado: 1+Math.floor(Math.random()*3)};
      emitir();
    },
    revelar() { if (turnos && fase === "pregunta") { fase = "resultados"; emitir(); } },
    defender(indice) {
      if (juego.id !== "quien-es-mas-probable" || fase !== "resultados" || indice !== q || defensa) return;
      defensa = Date.now() + 20000;
      emitir();
    },
    siguiente() {
      if (fase !== "resultados") return;
      defensa = null;
      historial = [...historial, { q, ultimoShot: !!dado() && usos().length === limite(), item: turnos ? juego.elegir(respuestas, pareja()) : lista[q], respuestas, ...(turnos ? { turno: turno() } : {}) }]; respuestas = {};
      if (q + 1 >= total()) fase = "final"; else { q++; fase = "pregunta"; }
      emitir();
    },
    reiniciar(nuevos) { semilla = Math.random(); defensa = null; lista = nuevos; q = 0; fase = "pregunta"; respuestas = {}; historial = []; salvavidas = {}; emitir(); }
  };
}
