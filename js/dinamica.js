export const eventos = [
  [
    "¡Modo estatua!",
    "Congélense en una pose dramática. Quien se ría primero hace de fotógrafo imaginario.",
  ],
  [
    "Juicio exprés",
    "Alguien defiende el resultado con la peor excusa posible. El resto hace de jurado.",
  ],
  [
    "¡En cámara lenta!",
    "Repitan su reacción al resultado como si fuera el final de una telenovela.",
  ],
  [
    "Festival de emojis",
    "A la cuenta de tres, todos manden una reacción. ¿Cuántos coincidieron?",
  ],
  [
    "Última hora",
    "Den la noticia de esta ronda como si acabara de caer un meteorito.",
  ],
  [
    "Premios de cine",
    "Improvisen un discurso de agradecimiento de cinco palabras. ¡Se vale llorar de mentira!",
  ],
  [
    "El doblaje",
    "Una persona mueve los labios y otra le inventa una frase sobre esta ronda.",
  ],
  [
    "Portada de disco",
    "Pongan cara de banda recién separada. Inventen el nombre del álbum.",
  ],
];

// Cada grupo usa el resumen público del propio juego. Nunca leemos nombres
// ni identificamos a quienes contestaron en Yo nunca nunca.
function categoria(juego, ronda, jugadores) {
  if (juego.tipoRespuesta === "turno") return ronda.item?.type ?? "pausa";
  const r = juego.resumir(ronda.respuestas, jugadores);
  if (!r.total) return "pausa";
  switch (juego.id) {
    case "a-o-b":
      if (r.mayoria === "empate") return "empate-ab";
      return r.a && r.b ? "mayoria-ab" : "acuerdo-ab";
    case "quien-es-mas-probable":
      return r.ganadores.length > 1 ? "empate-quien" : "ganador-quien";
    case "yo-nunca-nunca":
      return r.si && r.no ? "mezcla-nunca" : "coinciden-nunca";
  }
}

export function sorpresa(f, turnos, juego, catalogo) {
  const paso = 3 * (turnos ? f.grupo || f.jugadores.length : 1);
  if (f.fase !== "resultados" || (f.q + 1) % paso) return null;
  // Misma secuencia al reconectar, incluso si se pasó una carta.
  const inicio =
    f.sala?.meta?.order?.[0] ?? f.historial.find((h) => h.item)?.item?.id ?? "";
  let n = 0;
  for (const c of String(inicio)) n = (31 * n + c.charCodeAt(0)) >>> 0;
  const numero = (f.q + 1) / paso;
  if (!juego || !catalogo) return eventos[(n + numero) % eventos.length];

  // Reconstruir la selección a partir de las rondas cerradas permite volver
  // a una sala sin guardar sorteos en Firebase ni sincronizar contadores.
  const usos = new Map();
  let generales = 0;
  for (let q = paso - 1; q <= f.q; q += paso) {
    const ronda = q === f.q ? f : f.historial[q];
    if (!ronda) continue;
    const clave = categoria(juego, ronda, f.jugadores);
    const lista = catalogo[clave];
    const usados = usos.get(clave) || 0;
    if (Array.isArray(lista) && usados < lista.length) {
      usos.set(clave, usados + 1);
      const par = lista[(n + usados) % lista.length];
      if (Array.isArray(par) && par.length === 2 && par.every(t => typeof t === "string" && t)) {
        if (q === f.q) return par;
        continue;
      }
    }
    if (q === f.q) return eventos[(n + generales) % eventos.length];
    generales++;
  }
}

export function premios(juego, { historial, jugadores }) {
  const premios = [];
  function destacar(titulo, detalle, valor) {
    const filas = jugadores.map((j) => [j.name, valor(j.id)]);
    const max = Math.max(0, ...filas.map((x) => x[1]));
    if (max)
      premios.push([
        titulo,
        filas
          .filter((x) => x[1] === max)
          .map((x) => x[0])
          .join(" · "),
        detalle(max),
      ]);
  }
  if (juego.tipoRespuesta === "turno") {
    for (const [tipo, titulo] of [
      ["dare", "Sin miedo al ridículo"],
      ["truth", "Micrófono abierto"],
    ]) {
      destacar(
        titulo,
        (n) => n + " × " + (tipo === "truth" ? "Verdad" : "Reto"),
        (id) =>
          historial.filter(
            (h) =>
              h.item?.type === tipo &&
              (h.turno ?? Object.keys(h.respuestas)[0]) === id,
          ).length,
      );
    }
  } else {
    const rs = historial.map((h) => juego.resumir(h.respuestas, jugadores));
    if (juego.tipoRespuesta === "confesion") {
      const si = rs.reduce((n, r) => n + r.si, 0),
        no = rs.reduce((n, r) => n + r.no, 0);
      if (si + no)
        premios.push([
          si === no
            ? "Mitad santos, mitad caos"
            : si > no
              ? "Archivo desclasificado"
              : "Club de inocentes",
          "Todo el grupo",
          si + " sí · " + no + " nunca",
        ]);
    } else if (juego.tipoRespuesta === "eleccion") {
      const empates = rs.filter((r) => r.mayoria === "empate").length;
      if (empates)
        premios.push([
          "Ni con árbitro",
          "Todo el grupo",
          empates + " en empate",
        ]);
      destacar(
        "A contracorriente",
        (n) => n + " en minoría",
        (id) =>
          rs.filter((r, i) => {
            const v = historial[i].respuestas;
            return (
              r.a &&
              r.b &&
              r.a !== r.b &&
              (v.grupo ?? v)[id] === (r.a < r.b ? "A" : "B")
            );
          }).length,
      );
      if (!premios.length && rs.some((r) => r.total >= 2))
        premios.push([
          "Mente colmena",
          "Todo el grupo",
          "Siempre coincidieron al votar juntos",
        ]);
    } else {
      destacar(
        "La funa de la noche",
        (n) => n + (n === 1 ? " voto" : " votos"),
        (id) =>
          rs.reduce(
            (n, r) => n + (r.filas.find((x) => x.id === id)?.votos || 0),
            0,
          ),
      );
      const conVotos = rs.filter((r) => r.total);
      if (conVotos.length > 1)
        destacar(
          "Bajo sospecha",
          (n) => n + (n === 1 ? " vez" : " veces") + " en primer lugar",
          (id) => conVotos.filter((r) => r.ganadores.includes(id)).length,
        );
    }
  }
  return premios;
}
