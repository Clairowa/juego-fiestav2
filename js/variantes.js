// El orden y la disponibilidad los decide el motor. Las tarjetas solo explican cada acción.
import { el, conSvg } from "./dom.js?v=20.5.0";
import { gatito } from "./gatitos.js?v=20.5.0";

const grupos = {
  "el-sospechoso":{
    titulo:"Abre un caso", pista:"Los testigos describen a alguien. Los detectives votan. Uno de ellos es el sospechoso y no lo sabe.",
    "Clásico":["lupa","Los testigos escriben pistas reales sin decir el nombre."],
    "Expediente":["capas","Cada testigo recibe un tema para recordar una anécdota."],
    "Falso testimonio":["?","Un testigo inventa una pista. Descubre cuál y suma 1 más."]
  },
  paranoia:{
    titulo:"¿Cara o sello?", pista:"Lee en secreto y señala a alguien. Esa persona lanza la moneda. Cara revela la pregunta y sello la oculta.",
    "Clásico":["capas","Una pregunta del mazo por persona. Puedes pasar."],
    "Sin filtro":["texto","Mezcla preguntas del grupo con el mazo. Escribir es opcional."]
  },
  "fiesta-casino":{
    titulo:"¡A la mesa!", pista:"1 000 fichas ficticias por persona. Gana el mayor saldo. Sin dinero real.",
    "Campeonato":["estrella","Jueguen las cinco mesas en orden. Conserven el saldo entre juegos."],
    "Mesa libre":["cruce","Elige a qué jugar en cada ronda y cuándo ir al podio."]
  },
  libre:{
    titulo:"Elige el juego", pista:"Conservan el saldo al cambiar de mesa. Quien quede a cero vuelve con 50 fichas.",
    "Ruleta":["reloj","Rojo, negro o cero. Una tirada para todos."],
    "Blackjack":["capas","Pide cartas o plántate. Gana a la banca sin pasarte de 21."],
    "Dados mentirosos":["?","Mira tu dado. Sube la cantidad o acusa al anterior. Hay 50 fichas en juego."],
    "Tragamonedas":["estrella","Tres símbolos iguales devuelven 10 veces tus fichas."],
    "Todo o nada":["rayo","Duplica tu saldo con sol o luna. También puedes plantarte."]
  },
  "el-impostor": {
    titulo:"¿Quién sabe la palabra?", pista:"Den una pista por persona. Voten si quieren otra vuelta.",
    "Clásico":["lupa","Alguien no sabe la palabra y tendrá que improvisar."],
    "Camuflado":["capas","El impostor recibe una palabra parecida a la del grupo."],
    "Doble impostor":["pareja","Hay dos infiltrados. Basta descubrir a uno para que intente adivinar."],
    "Clásico + sorpresa":["rayo","En 1 de cada 10 partidas, ¡todos pueden ser impostores!"],
  },
  "bomba-de-palabras": {
    titulo:"¿Cómo se pasa?", pista:"Dos vidas por persona. Responde sin repetir antes de que explote.",
    "Categorías":["capas","Di algo de la categoría y pasa la bomba en orden."],
    "Letra sorpresa":["A","Tu respuesta debe contener la letra. Con M vale «combi»."],
    "Orden caótico":["cruce","Cada pase elige a otra persona al azar. ¡Atentos!"],
  },
  "palabra-prohibida": {
    titulo:"¿Cómo darán pistas?", pista:"Dos equipos, 45 s y dos pases por turno. Eviten las cinco palabras de la tarjeta.",
    "Clásico":["texto","Explica sin decir la palabra ni sus derivados."],
    "Una palabra":["1","Solo puedes decir una palabra por carta. Elige bien."],
    "Preguntas":["?","Todas las pistas deben ser preguntas."],
    "Mímica":["mano","Usa gestos y movimientos, sin hablar."],
  },
  "cuanto-me-conoces": {
    titulo:"¿Qué van a adivinar?", pista:"El anfitrión elige la variante para toda la sala.",
    "Preguntas":["?","Adivina qué opción eligió el protagonista. Sumas 1 por acierto."],
    "¿De quién es?":["lupa","Escriban en secreto. Suma 1 por reconocer al autor o despistar a la mayoría."],
  },
  "charadas": {
    titulo:"¿Cómo van a actuar?", pista:"Actúa en silencio. El grupo adivina en voz alta.",
    "Individual":["estrella","Cada persona actúa una vez y suma sus propios puntos."],
    "Sol y Luna":["pareja","Dos equipos se alternan. Los aciertos suman para todo tu equipo."],
  },
  "duracion": {
    titulo:"Tiempo por turno", pista:"El mismo tiempo para todos. Cada acierto vale un punto.",
    "30 s":["rayo","Rápido. Actúa o pasa sin pensarlo mucho."],
    "60 s":["reloj","Un minuto para encadenar varios aciertos."],
    "90 s":["estrella","Más tiempo para las mímicas difíciles."],
  },
  "quien-soy": {
    titulo:"¿Quién elige la identidad?", pista:"Tienes 60 s para adivinar con preguntas de sí o no.",
    "Al azar":["cruce","El juego elige una identidad del mazo."],
    "Entre amigos":["texto","Un amigo te escribe una identidad en secreto o elige una al azar."],
  },
};
const dibujos = {
  lupa:"M16 10a6.7 6.7 0 1 1-13.4 0 6.7 6.7 0 1 1 13.4 0M14.5 15l7 7M6 10q0-3 3-3",
  capas:"M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  pareja:"M10 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 20v-2a5 5 0 0 1 10 0v2m0-2a5 5 0 0 1 10 0v2",
  rayo:"M14 2 4 14h7l-1 8 10-12h-7Z",
  cruce:"M2 6h3c6 0 7 12 13 12h4l-3-3m3 3-3 3M2 18h3q3 0 5-4m4-5q2-3 4-3h4l-3-3m3 3-3 3",
  texto:"M5 3h14q3 0 3 3v9q0 3-3 3h-9l-6 4v-4q-2 0-2-3V6q0-3 3-3M7 8h10M7 13h6",
  mano:"M6 13V6a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-6a1.7 1.7 0 0 1 3.4 0v7-4a1.7 1.7 0 0 1 3.4 0v7C20 22 12 25 7 19L2 13q0-4 4 0Z",
  estrella:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z",
  reloj:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2",
};

export function variantes(id, v) {
  if (!v.actor || !["inicio","duracion","libre"].includes(v.fase)) return;
  const grupo = grupos[v.fase === "inicio" ? id : v.fase];
  if (!grupo || !v.buttons.every(label => grupo[label])) return;
  let ayuda = "";
  if (id === "el-impostor" && !v.buttons.includes("Doble impostor")) ayuda = "Doble impostor se habilita desde 6 jugadores.";
  if (id === "charadas" && v.buttons.length === 1) ayuda = "Sol y Luna se habilita desde 4 jugadores.";
  if (id === "cuanto-me-conoces" && v.buttons.length === 1) ayuda = "¿De quién es? se habilita desde 3 jugadores.";
  return {grupo, ayuda};
}
export function selectorVariantes(box, modo, v, datos, pulsar) {
  const {grupo, ayuda} = datos;
  const dibujo = gatito(modo.id) || modo.ilustracion;
  const titulo = el("section", {class:"cabecera-variantes"}, el("h1",{},grupo.titulo),
    el("p",{},grupo.pista), conSvg("span",{"aria-hidden":"true"},dibujo));
  const opciones = el("div",{class:"mesa-acciones variantes-mesa"});
  for (const [i,label] of v.buttons.entries()) {
    const [simbolo,desc] = grupo[label];
    const marca = el("b",{"aria-hidden":"true"});
    if (dibujos[simbolo]) marca.append(conSvg("span",{},
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+dibujos[simbolo]+'"/></svg>'));
    else marca.textContent = simbolo;
    const b = el("button",{type:"button", "aria-label":label, "aria-describedby":"variante-"+i},
      marca, el("span",{},el("strong",{},label), el("small",{id:"variante-"+i},desc)),
      el("i",{"aria-hidden":"true"},"›"));
    b.onclick = () => pulsar(i);
    opciones.append(b);
  }
  box.append(titulo, opciones);
  if (ayuda) box.append(el("small",{class:"nota-variante"}, ayuda));
}
