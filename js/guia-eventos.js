import { insignia } from "./insignias.js?v=15.2.3";
// Solo se descarga al abrir la guía. Los textos y poderes vienen de los mazos reales.
import { el, conSvg } from "./dom.js?v=15.2.3";
import { eventos } from "./dinamica.js?v=15.2.3";
import { rarezas } from "./sorteo.js?v=15.2.3";

export const grupos = {
  "quien-es-mas-probable": { "ganador-quien": "Una persona gana", "empate-quien": "Empate" },
  "yo-nunca-nunca": { "coinciden-nunca": "Todos coinciden", "mezcla-nunca": "Respuestas divididas" },
  "verdad-o-reto": { truth: "Verdad", dare: "Reto" },
  "a-o-b": { "empate-ab": "Empate", "mayoria-ab": "Mayoría", "acuerdo-ab": "Unanimidad" },
};
const ficha = (titulo, texto, tipo = titulo) => el("div", { class: "guia-modalidad" }, insignia(tipo),
  el("strong", {}, titulo), el("p", {}, texto));
function bloque(item, detalle, ...contenido) {
  const juego = typeof item !== "string";
  const titulo = juego ? item.nombre : item;
  const icono = juego ? conSvg("span", {
    class: "insignia juego-evento", "aria-hidden": "true", style: "--placa:" + item.color,
  }, item.ilustracion) : insignia(titulo);
  return el("details", {}, el("summary", {}, icono,
    el("span", {}, titulo, el("small", {}, detalle))), ...contenido);
}
const actividad = ([titulo, texto]) => ficha(titulo, texto);
const extras = {
  "quien-es-mas-probable": ["¡Defiéndete!", "Si gana una sola persona, puede defenderse durante 20 segundos en la primera ronda y cada tres después. El resultado se mantiene."],
  "verdad-o-reto": ["Salvavidas Shot", "Puedes saltarte la carta y tirar el dado. Tienes un uso por persona o dos si hay más de diez turnos. El brindis es opcional."],
  "fiesta-cards": ["Misión personal", "En línea, abre Misión para recibir un reto privado. Con Dinamismo también pueden salir retos presenciales. Puedes pasar sin penalización."],
  "bomba-de-palabras": ["¡Boom!", "Al perder una vida puedes recibir una consigna, incluso en la última explosión. Cumplirla no recupera vidas. Puedes desactivarlas al crear la partida."],
  "palabra-prohibida": ["Reto de equipo", "Sol y Luna reciben un reto antes del reloj. Al final, el equipo que pierde recibe una misión de grupo. En empate se omite. Ninguna cambia los puntos."],
};

async function leer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Catálogo no disponible");
  return r.json();
}

export async function mostrarEventos(zona, modos) {
  const [catalogo, ruleta] = await Promise.all([
    leer("data/content/eventos.json?v=15.2.3"), leer("data/content/ruleta.json?v=15.2.3"),
  ]);
  if (!zona.isConnected) return;
  const comunes = modos.filter(m => grupos[m.id]).map(m => m.nombre).join(" · ");
  zona.replaceChildren(
    el("h2", {}, "Sorpresas de ronda"),
    el("p", {}, "Cada tres rondas completas puede salir una actividad según el resultado. No da puntos ni poderes."),
  );
  for (const m of modos) {
    const categorias = grupos[m.id];
    if (!categorias) continue;
    const lista = bloque(m, "En línea y un solo celular");
    if (extras[m.id]) lista.append(actividad(extras[m.id]));
    for (const [clave, nombre] of Object.entries(categorias))
      lista.append(el("h3", {}, nombre), ...catalogo[clave].map(actividad));
    zona.append(lista);
  }
  zona.append(el("h2", {}, "En los cuatro juegos"), el("p", {}, comunes),
    bloque("Sorpresas compartidas", "Cuando se pasa o se agotan las propuestas",
      el("h3", {}, "Sin respuesta o carta pasada"), ...catalogo.pausa.map(actividad),
      el("h3", {}, "Al agotar un grupo"), ...eventos.map(actividad)),
    bloque("Reacción colectiva", "La mayoría activa una animación",
      ficha("¡Todos a una!", "Si más de la mitad elige la misma reacción en ocho segundos, se activa un efecto grupal. No cambia el resultado.")),
    bloque("Ruleta de misiones", "Completa tu misión para usar un poder",
      el("p", {}, "Solo algunas partidas tienen misiones. Si salen, una o dos personas reciben un mensaje privado en la segunda o tercera ronda. Al cumplirla se anuncia el logro. Los poderes se acuerdan en grupo y no modifican votos ni puntos."),
      ...rarezas.map((nombre, i) => bloque(nombre, [60,30,10][i] + " % · Hasta " + (i+2) + " rondas",
        ...ruleta.niveles.slice(0,2).flatMap((nivel, n) => [
          el("h3", {}, n ? "Picante" : "Normal"),
          ...nivel[i].poderes.map(p => ficha(...p.split(" · "), nombre)),
        ]), el("p", {}, "La intensidad +18 tiene poderes propios, solo para partidas habilitadas.")))),
    el("h2", {}, "Otros juegos"));
  for (const m of modos) {
    if (!grupos[m.id] && extras[m.id])
      zona.append(bloque(m, extras[m.id][0], actividad(extras[m.id])));
  }
}
