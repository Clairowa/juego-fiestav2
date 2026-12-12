// A o B: dos alternativas, voto individual online y registro de votos por
// jugador en un solo celular. No hay respuestas correctas ni puntuación.
const validaOpcion = v => v === "A" || v === "B";
const mapa = v => v !== null && typeof v === "object" && !Array.isArray(v);

export default {
  id: "a-o-b",
  tipoRespuesta: "eleccion",
  segundos: 25,

  validar(resp, { jugadores, modalidad }) {
    if (modalidad === "online") return validaOpcion(resp);
    if (modalidad !== "local" || !mapa(resp)) return false;
    const ids = new Set(jugadores.map(j => j.id));
    return Object.entries(resp).every(([id, voto]) => ids.has(id) && validaOpcion(voto));
  },

  resumir(respuestas, jugadores) {
    const ids = new Set(jugadores.map(j => j.id));
    const votos = mapa(respuestas?.grupo) ? respuestas.grupo : respuestas || {};
    let a = 0, b = 0;
    for (const [id, voto] of Object.entries(votos)) {
      if (!ids.has(id)) continue;
      if (voto === "A") a++;
      else if (voto === "B") b++;
    }
    const total = a + b;
    const porcentajeA = total ? Math.round(a / total * 100) : 0;
    return {
      a, b, total, sinRespuesta: ids.size - total,
      porcentajeA, porcentajeB: total ? 100 - porcentajeA : 0,
      mayoria: !total ? null : a === b ? "empate" : a > b ? "A" : "B"
    };
  },

  final(historial, jugadores) {
    return historial.map(h => ({ item: h.item, ...this.resumir(h.respuestas, jugadores) }));
  }
};
