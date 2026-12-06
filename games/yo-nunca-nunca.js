// Yo nunca nunca: online cada persona responde un booleano, local se confirma
// el conjunto de jugadores que sí lo hicieron. Nunca exige beber ni revelar detalles.
export default {
  id: "yo-nunca-nunca", segundos: 20, tipoRespuesta: "confesion",
  validar(resp, { jugadores, modalidad }) {
    if (modalidad === "online") return typeof resp === "boolean";
    return Array.isArray(resp) && new Set(resp).size === resp.length
      && resp.every(id => jugadores.some(j => j.id === id));
  },
  resumir(respuestas, jugadores) {
    const ids = new Set(jugadores.map(j => j.id));
    let si = 0, no = 0;
    if (Object.hasOwn(respuestas || {}, "grupo")) {
      const grupo = respuestas.grupo;
      if (Array.isArray(grupo)) {
        si = new Set(grupo.filter(id => ids.has(id))).size;
        no = jugadores.length - si;
      }
    } else {
      for (const [id, respuesta] of Object.entries(respuestas || {})) {
        if (!ids.has(id)) continue;
        if (respuesta === true) si++;
        else if (respuesta === false) no++;
      }
    }
    return { si, no, sinRespuesta: Math.max(0, jugadores.length-si-no), total: si+no };
  },
  final(historial, jugadores) {
    return historial.map(h => ({item:h.item, ...this.resumir(h.respuestas,jugadores)}));
  }
};
