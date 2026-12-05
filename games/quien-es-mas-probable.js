// Reglas del modo ¿Quién es más probable? (Etapa 6). El motor (game-engine.js) no sabe nada de este juego: solo usa esta interfaz.
export default {
  id: "quien-es-mas-probable",
  segundos: 20, // tiempo para votar en línea
  votosPor: item => Math.min(3, Math.max(1, item.votos || 1)),
  // A quién se puede votar. En línea nadie vota por sí mismo; en un solo celular se elige entre todos.
  objetivos: (yo, jugadores) => jugadores.filter(j => j.id !== yo),
  // Una respuesta es la lista de personas elegidas: sin repetir, de la sala, sin uno mismo y no más que los votos de la pregunta.
  validar(resp, { item, yo, jugadores }) {
    const n = this.votosPor(item);
    return Array.isArray(resp) && resp.length >= 1 && resp.length <= n && new Set(resp).size === resp.length
      && resp.every(id => id !== yo && jugadores.some(j => j.id === id));
  },
  // respuestas: { quien: [ids votados] }. Devuelve cuántos votos recibió cada jugador y quién ganó la ronda.
  resumir(respuestas, jugadores) {
    const cuenta = Object.fromEntries(jugadores.map(j => [j.id, 0]));
    for (const r of Object.values(respuestas || {})) for (const id of new Set(Array.isArray(r) ? r : Object.values(r || {}))) if (id in cuenta) cuenta[id]++;
    const filas = jugadores.map(j => ({ id: j.id, votos: cuenta[j.id] })).sort((a, b) => b.votos - a.votos);
    const max = filas.length ? filas[0].votos : 0;
    return { filas, max, total: filas.reduce((s, f) => s + f.votos, 0), ganadores: max > 0 ? filas.filter(f => f.votos === max).map(f => f.id) : [] };
  },
  textos: {
    instruccionOnline: n => n > 1 ? `Elige a ${n} personas (hasta ${n})` : "Elige a una persona",
    instruccionLocal: n => n > 1 ? `Cuenten 3, 2, 1 y señalen. Toquen a las ${n} personas más señaladas` : "Cuenten 3, 2, 1 y señalen. Toquen a la persona más señalada",
    titular(resumen, nombres) {
      if (!resumen.ganadores.length) return "Nadie recibió votos";
      return resumen.ganadores.length === 1 ? `Más probable: ${nombres(resumen.ganadores)}` : `Empate: ${nombres(resumen.ganadores)}`;
    },
    rankingTitulo: "El más probable de todos"
  }
};
