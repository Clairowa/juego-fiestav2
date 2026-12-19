import { insignia } from "./insignias.js?v=18.7.0";
// Solo se descarga al abrir la guía. Los textos y poderes vienen de los mazos reales.
import { el, conSvg } from "./dom.js?v=18.7.0";

import { cargarEventos } from "./dinamica.js?v=18.7.0";
import { rarezas } from "./sorteo.js?v=18.7.0";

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
  "fiesta-cards": ["Dado de la derrota", "En Picante y Con alcohol (+18), cada perdedor puede lanzar el dado de 1 a 3 shots o pasar. A veces aparece La excusa del siglo. También vale sin alcohol."],
  "bomba-de-palabras": ["¡Boom!", "Al perder una vida puedes recibir una consigna, incluso en la última explosión. Cumplirla no recupera vidas. Puedes desactivarlas al crear la partida."],
  "palabra-prohibida": ["Reto de equipo", "Sol y Luna reciben un reto antes del reloj. Al final, el equipo que pierde recibe una misión de grupo. En empate se omite. Ninguna cambia los puntos."],
};

async function leer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Catálogo no disponible");
  return r.json();
}

export async function mostrarEventos(zona, modos, seccion="Eventos") {
  const [catalogo, ruleta] = await Promise.all([
    cargarEventos(), seccion==="Beneficios" ? leer("data/content/ruleta.json?v=18.7.0") : null,
  ]);
  if (!zona.isConnected) return;
  if (!Object.keys(catalogo).length) throw Error("Falta el catálogo de eventos");
  const grupos = {};
  for (const e of Object.values(catalogo)) (grupos[e.juego] ??= []).push(e);
  const comunes = modos.filter(m => grupos[m.id] && !m.mesa)
    .map(m => m.nombre).join(" · ");
  zona.replaceChildren();
  if(seccion!=="Beneficios") {
    zona.append(
      el("h2", {}, "Sorpresas de ronda"),
      el("p", {}, "Dependen de lo que ocurra al jugar. Pueden pasar partidas sin eventos. Nunca se repiten y hay al menos tres rondas entre ellos."),
    );
    for (const m of modos) {
      const categorias = grupos[m.id];
      if (!categorias) continue;
      const lista = bloque(m, "En línea y un solo celular");
      if (extras[m.id]) lista.append(actividad(extras[m.id]));
      if (categorias.some(e => e.consulta))
        lista.append(el("p",{}, "Con 4 o más, la encuesta dura 5 s en línea o 5 s por persona al pasar el celular. Solo se revela con unanimidad. Quien anota en local ya conoce las respuestas."));
      for (const e of categorias)
        lista.append(ficha(e.titulo, e.cuando + (e.consulta ? " Votación para revelar." : " «"+e.frases[0]+"»")));
      zona.append(lista);
    }
    if(!zona.querySelector("details")) zona.replaceChildren();
    for(const m of modos) if(!grupos[m.id] && extras[m.id]) zona.append(bloque(m,extras[m.id][0],actividad(extras[m.id])));
    return;
  }
  zona.append(el("h2", {}, "Misiones y reacciones"), el("p", {}, comunes),
    bloque("Reacción colectiva", "La mayoría activa una animación",
      ficha("¡Todos a una!", "Si más de la mitad elige la misma reacción en ocho segundos, se activa un efecto grupal. No cambia el resultado.")),
    bloque("Ruleta de misiones", "Completa tu misión para usar un poder",
      el("p", {}, "Solo algunas partidas tienen misiones. Si salen, una o dos personas reciben un mensaje privado en la segunda o tercera ronda. Al cumplirla se anuncia el logro. Los poderes se acuerdan en grupo y no modifican votos ni puntos."),
      ...rarezas.map((nombre, i) => bloque(nombre, [60,30,10][i] + " % · Hasta " + (i+2) + " rondas",
        ...ruleta.niveles.slice(0,2).flatMap((nivel, n) => [
          el("h3", {}, n ? "Picante" : "Normal"),
          ...nivel[i].poderes.map(p => ficha(...p.split(" · "), nombre)),
        ]), el("p", {}, "La intensidad +18 tiene poderes propios, solo para partidas habilitadas.")))));
}
