function opciones(s) {
  return s.deck[s.pos].personas ? s.names : s.deck[s.pos].opciones;
}
function tabla(s) {
  return s.names.map((name, i) => name + " · " + s.points[i]).join("\n");
}
export function vista(s) {
  const c = s.deck[s.pos];
  switch (s.phase) {
    case "inicio":
      return {
        title: "¿Quién conoce mejor al grupo?",
        note: "Una vuelta completa. Primero responde el protagonista. Cada acierto suma un punto. Puedes pasar.",
        buttons: ["Empezar"],
      };
    case "secreto":
    case "predice":
      return {
        privado: true,
        title:
          s.phase === "secreto"
            ? "Tu respuesta secreta"
            : "¿Qué eligió " + s.names[s.pos] + "?",
        note: c.text,
        buttons: [...opciones(s), "Pasar"],
      };
    case "revela":
      return {
        title:
          s.names[s.pos] +
          (s.pass ? " pasó" : " eligió " + opciones(s)[s.answer]),
        note:
          (s.pass
            ? ""
            : "Acertaron · " + (s.hits.join(", ") || "Nadie") + "\n") +
          tabla(s),
        buttons: [
          s.pos + 1 === s.names.length ? "Ver final" : "Siguiente protagonista",
        ],
      };
    case "fin": {
      const max = Math.max(...s.points);
      const top = s.names.filter((_, i) => s.points[i] === max);
      return {
        title: (top.length > 1 ? "Empate · " : "Ganó ") + top.join(", "),
        note: tabla(s),
      };
    }
  }
}
export function actuar(s, a) {
  const n = s.names.length;
  switch (s.phase) {
    case "inicio":
      s.points = s.names.map(() => 0);
      s.phase = "secreto";
      break;
    case "secreto":
      s.answer = a;
      s.hits = [];
      s.pass = a === opciones(s).length;
      if (s.pass) s.phase = "revela";
      else {
        s.phase = "predice";
        s.i = (s.i + 1) % n;
      }
      break;
    case "predice":
      if (a === s.answer) {
        s.points[s.i]++;
        s.hits.push(s.names[s.i]);
      }
      s.i = (s.i + 1) % n;
      if (s.i === s.pos) s.phase = "revela";
      break;
    case "revela":
      if (++s.pos === n) {
        s.phase = "fin";
        s.i = 0;
      } else {
        s.i = s.pos;
        s.phase = "secreto";
      }
      break;
  }
}
export default { vista, actuar };
