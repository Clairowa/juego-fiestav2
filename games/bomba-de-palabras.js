import { azar, limpia } from "../js/mesa.js?v=14.0.0";
function siguiente(s) {
  const otros = s.names.map((_, i) => i).filter((i) => s.lives[i] && i !== s.i);
  s.i =
    s.tipo === 2
      ? otros[azar(otros.length)]
      : (otros.find((i) => i > s.i) ?? otros[0]);
}
function vidas(s) {
  return s.names
    .map((n, i) => n + " " + ("♥".repeat(s.lives[i]) || "×"))
    .join(" · ");
}
export function vista(s) {
  switch (s.phase) {
    case "inicio":
      return {
        title: "Dos vidas por persona",
        note: "La bomba explota en 20 a 45 segundos. El grupo decide si la respuesta encaja. No repitan dentro de la categoría.",
        buttons: ["Categorías", "Letra sorpresa", "Orden caótico"],
      };
    case "prepara":
      return {
        title: s.explosion || "¿Listos?",
        note: vidas(s),
        buttons: ["Encender bomba"],
      };
    case "bomba":
      return {
        title: s.deck[s.pos % s.deck.length].text,
        note: [
          s.letra ? "Debe contener la letra " + s.letra : "",
          s.last,
          vidas(s),
        ]
          .filter(Boolean)
          .join("\n"),
        campo: s.online ? "Tu respuesta" : null,
        buttons: ["Pasar bomba"],
      };
    case "fin":
      return {
        title: "¡Ganó " + s.names[s.i] + "!",
        note: s.explosion + "\n" + vidas(s),
      };
  }
}
export function actuar(s, a, t, now) {
  if (s.phase === "inicio") {
    s.tipo = a;
    s.lives = s.names.map(() => 2);
    s.phase = "prepara";
    return;
  }
  if (s.phase === "prepara") {
    s.phase = "bomba";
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
  s.explosion =
    "¡Boom! " +
    s.names[s.i] +
    (--s.lives[s.i] ? " pierde una vida" : " queda fuera");
  siguiente(s);
  s.pos++;
  s.phase = s.lives.filter(Boolean).length === 1 ? "fin" : "prepara";
}
export default { vista, actuar, tiempo };
