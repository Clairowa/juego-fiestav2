import { limpia } from "../js/mesa.js?v=20.5.0";
function turno(s) {
  return s.teams[s.round % 2][
    Math.floor(s.round / 2) % s.teams[s.round % 2].length
  ];
}
// La semilla es independiente de la palabra secreta y sobrevive al relevo.
function dinamica(s) {
  const semilla = s.semillaReto ?? 0;
  if (s.phase === "fin") {
    if (s.points[0] === s.points[1]) return;
    const perdedor = s.points[0] < s.points[1] ? "Sol" : "Luna";
    return { titulo: "Misión opcional · " + perdedor, grupo: "grupo", indice: semilla };
  }
  // Un reto por equipo, en el mismo par de turnos y antes del reloj.
  if (Math.floor(s.round / 2) !== semilla % 2) return;
  return { titulo: "Reto de equipo · Opcional", grupo: s.tipo, indice: (semilla >>> 1) + s.round % 2 };
}

export function vista(s) {
  if (s.phase === "inicio")
    return {
      title: "Dos equipos",
      note: "Los equipos se forman alternando la lista. Dos turnos por equipo, 45 s y dos pases por turno. Quien explica registra aciertos y anula derivados o términos prohibidos.",
      buttons: ["Clásico", "Una palabra", "Preguntas", "Mímica"],
    };
  const panel = {
    tipo: "equipos",
    valores: s.points,
    equipos: s.teams,
    activo: s.round % 2,
  };
  const team = s.round % 2 ? "Luna" : "Sol";
  if (s.phase === "fin")
    return {
      title:
        s.points[0] === s.points[1]
          ? "¡Empate!"
          : "¡Ganó " + (s.points[0] > s.points[1] ? "Sol" : "Luna") + "!",
      panel,
      dinamica: dinamica(s),
    };
  if (s.phase === "listo")
    return {
      title: "Equipo " + team + " · " + s.tipo,
      panel,
      dinamica: dinamica(s),
      note: s.names[s.i]+" explica. Solo esa persona mira el celular. "+({
        "Mímica":"Usa gestos, sin hablar.",
        "Preguntas":"Da las pistas en forma de pregunta.",
        "Una palabra":"Una sola palabra de pista por carta."
      }[s.tipo] || "No digas la palabra, sus derivados ni los cinco términos de la tarjeta."),
      buttons: ["Empezar 45 s"],
    };
  const c = s.deck[s.pos % s.deck.length],
    escrito = s.online && s.tipo !== "Mímica";
  const publico =
    team + " · " + s.tipo + "\n" + (s.clue || "Escuchen la pista");
  return {
    privado: true,
    title: c.text,
    panel,
    prohibidas: c.evitar,
    note: publico,
    publico,
    clock: s.end,
    efecto: { carta: s.pos, accion: s.accion, pases: 2-s.passes },
    campo: escrito ? "Pista escrita (opcional)" : null,
    buttons: [
      ...(escrito ? ["Enviar pista"] : []),
      "Acierto",
      "Anular",
      ...(s.passes < 2 ? ["Pasar"] : []),
    ],
  };
}
export function actuar(s, a, t, now) {
  if (s.phase === "inicio") {
    s.semillaReto = now % 120;
    s.teams = [[], []];
    s.names.forEach((_, i) => s.teams[i % 2].push(i));
    s.round = 0;
    s.points = [0, 0];
    s.tipo = vista(s).buttons[a];
    s.phase = "listo";
    return;
  }
  if (s.phase === "listo") {
    s.phase = "describe";
    s.end = now + 45000;
    s.passes = 0;
    delete s.accion;
    s.enviada = false;
    s.clue = "";
    return;
  }
  const accion = vista(s).buttons[a],
    c = s.deck[s.pos % s.deck.length];
  if (accion === "Enviar pista") {
    if (s.tipo === "Una palabra" && (limpia(t).includes(" ") || s.enviada))
      return "Solo una palabra por carta.";
    if (s.tipo === "Preguntas" && !t.endsWith("?"))
      return "Escribe una pregunta.";
    if (
      ![c.text, ...c.evitar].some((x) =>
        (" " + limpia(t) + " ").includes(" " + limpia(x) + " "),
      )
    ) {
      s.clue = t;
      s.enviada = true;
      return;
    }
  }
  s.accion = accion === "Acierto" ? "acierto" : accion === "Pasar" ? "pasar" : "anular";
  if (accion === "Acierto") s.points[s.round % 2]++;
  if (accion === "Pasar") s.passes++;
  s.pos++;
  s.enviada = false;
  s.clue =
    accion === "Enviar pista" ? "Carta anulada por término prohibido" : "";
}
export function tiempo(s) {
  s.end = 0;
  s.pos++;
  if (++s.round === 4) {
    s.phase = "fin";
    s.i = 0;
  } else {
    s.i = turno(s);
    s.phase = "listo";
  }
}
export default { vista, actuar, tiempo };
