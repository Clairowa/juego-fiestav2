import { azar, limpia } from "../js/mesa.js?v=16.1.0";
function siguiente(s) {
  const otros = s.names.map((_, i) => i).filter((i) => s.lives[i] && i !== s.i);
  s.i =
    s.tipo === 2
      ? otros[azar(otros.length)]
      : (otros.find((i) => i > s.i) ?? otros[0]);
}
function consigna(s) {
  if (s.consignas === false || s.afectado == null) return;
  return {
    titulo: "Consigna opcional · " + s.names[s.afectado],
    grupo: "explosion",
    indice: (s.semilla ?? 0) + s.pos - 1,
  };
}

export function vista(s) {
  switch (s.phase) {
    case "inicio":
      return {
        title: "Dos vidas por persona",
        note: "La bomba explota en 20 a 45 segundos. El grupo decide si la respuesta encaja. No repitan dentro de la categoría.",
        buttons: ["Categorías", "Letra sorpresa", "Orden caótico"],
      };
    case "rescate":
      return {
        title: s.explosion,
        note: "El grupo cuenta cinco segundos y decide si lo lograste. Si pasas, se mantiene el resultado.",
        buttons: ["Lo logré · Recuperar vida", "Pasar"],
      };
    case "prepara":
      return {
        title: s.explosion || "¿Listos?",
        dinamica: consigna(s),
        panel: { tipo: "vidas", valores: s.lives },
        buttons: ["Encender bomba"],
      };
    case "bomba":
      return {
        // Sustitución literal: un nombre con $& o etiquetas nunca se interpreta.
        title: s.deck[s.pos % s.deck.length].text.replace(
          "[nombre]", () => s.names[s.protagonista ?? 0],
        ),
        note: [s.letra ? "Debe contener la letra " + s.letra : "", s.last]
          .filter(Boolean)
          .join("\n"),
        panel: { tipo: "vidas", valores: s.lives },
        campo: s.online ? "Tu respuesta" : null,
        buttons: ["Pasar bomba"],
      };
    case "fin":
      return {
        title: "¡Ganó " + s.names[s.i] + "!",
        note: s.explosion,
        dinamica: consigna(s),
        panel: { tipo: "vidas", valores: s.lives },
      };
  }
}
export function actuar(s, a, t, now) {
  if (s.phase === "rescate") {
    if (!a) {
      s.lives[s.i] = 1;
      s.explosion = s.names[s.i] + " vuelve con una vida";
    }
    s.i = s.relevo;
    delete s.relevo;
    delete s.afectado;
    s.phase = s.lives.filter(Boolean).length === 1 ? "fin" : "prepara";
    return;
  }
  if (s.phase === "inicio") {
    s.tipo = a;
    s.semilla = now % 10000;
    s.lives = s.names.map(() => 2);
    s.phase = "prepara";
    return;
  }
  if (s.phase === "prepara") {
    s.phase = "bomba";
    if (s.deck[s.pos % s.deck.length].text.includes("[nombre]")) {
      s.protagonista = ((s.protagonista ?? s.semilla ?? 0) + 1) % s.names.length;
    }
    s.end = now + 20000 + azar(25001);
    s.used = [];
    s.last = "";
    s.letra = s.tipo === 1 ? "AEIORSLN"[azar(8)] : "";
    return;
  }
  if (s.online) {
    const word = limpia(t);
    if (s.used.includes(word)) return "Ya se dijo. Prueba otra.";
    if (!word.includes(s.letra.toLowerCase()))
      return "Falta la letra " + s.letra;
    s.used.push(word);
    s.last = s.names[s.i] + " · " + t;
  }
  siguiente(s);
}
export function tiempo(s) {
  s.end = 0;
  s.afectado = s.i;
  s.explosion =
    "¡Boom! " +
    s.names[s.i] +
    (--s.lives[s.i] ? " pierde una vida" : " queda fuera");
  siguiente(s);
  s.pos++;
  s.phase = s.lives.filter(Boolean).length === 1 ? "fin" : "prepara";
}
export default { vista, actuar, tiempo };
