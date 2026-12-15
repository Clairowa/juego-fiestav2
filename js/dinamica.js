const eventos = [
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

export function sorpresa(f, turnos) {
  const paso = 3 * (turnos ? f.grupo || f.jugadores.length : 1);
  if (f.fase !== "resultados" || (f.q + 1) % paso) return null;
  // Misma secuencia al reconectar, incluso si se pasó una carta.
  const inicio =
    f.sala?.meta?.order?.[0] ?? f.historial.find((h) => h.item)?.item?.id ?? "";
  let n = 0;
  for (const c of String(inicio)) n = (31 * n + c.charCodeAt(0)) >>> 0;
  return eventos[(n + (f.q + 1) / paso) % eventos.length];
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
