// Solo utiliza la fase pública. El relevo nunca indica si se recibió una pista,
// quién conoce el nombre ni qué pregunta o dado se va a ver.
import { el } from "./dom.js?v=20.2.0";

const caso = [
  ["Roles", "Los testigos ven el nombre y dejan pistas. Los detectives no lo ven. Uno de ellos es el sospechoso sin saberlo.", "declarar"],
  ["Pistas", "Lean las pistas anónimas en voz alta. Por ejemplo, «siempre pide ají hasta para la sopa».", "evidencia"],
  ["Voto", "Los detectives eligen a quien encaja, incluso a sí mismos. Los testigos cierran su turno en secreto.", "acusar", "detectar"],
  ["Cierre", "El sospechoso puede defenderse y luego adivina quién escribió cada pista. Cada acierto vale un punto.", "captura", "defensa", "autor", "veredicto", "cierre", "sinPistas"]
];
const secreto = [
  ["Pregunta", "En Sin filtro pueden dejar preguntas anónimas antes de empezar. Quien recibe una pregunta la lee en silencio.", "buzon", "elegir"],
  ["Elección", "Por ejemplo, si te preguntan «¿Con quién te irías de viaje?» y eliges a Dani, Dani lanza la moneda.", "lanzar"],
  ["Moneda", "Cara revela la pregunta y sello guarda el secreto. Cada persona puede repetir una tirada por partida. La segunda vale.", "girar", "decidir"],
  ["Cierre", "Le toca leer al siguiente. Pueden pasar sin explicar su elección. No hay puntos.", "destino"]
];
const casino = [
  ["Fichas", "Cada persona empieza con 1 000 fichas ficticias. El saldo pasa de una mesa a la siguiente.", "fichas"],
  ["Jugada", "Jueguen por turnos. En los dados, miren su número en secreto.", "color", "veintiuno", "manoFinal", "mentir", "cantidad", "suerte"],
  ["Saldo", "Al abrir otra mesa, quien se quedó en cero recibe 50 fichas. Gana quien termina con más fichas.", "caja"]
];
const mesas = [
  "Si pones 50 al rojo y sale rojo, recuperas tus 50 y ganas otras 50. Con el cero recibirías 1 800 en total.",
  "Acércate a 21 sin pasarte. Las figuras valen 10, el as vale 1 u 11. La banca pide hasta 17. Empatar devuelve tu apuesta.",
  "«Dos dados con el 4» significa que entre todos hay al menos dos cuatros. El siguiente sube a tres o más de cualquier cara, o dice «¡Mentira!». Quien pierde paga 50 fichas.",
  "Con 50 fichas, dos símbolos iguales devuelven 100 en total y tres iguales devuelven 500. Cada persona tiene su propia tirada.",
  "Si aciertas sol o luna duplicas tu saldo. Si fallas, pierdes todo. Puedes conservar tus fichas sin apostar."
];
const rutas = {"el-sospechoso":caso, paranoia:secreto, "fiesta-casino":casino};
// La primera explicación se toma de la guía del catálogo. El marcador de
// pasos desaparece durante los turnos con reloj y nunca anticipa la bomba.
const etapas = {
  "el-impostor":[["Roles","rol"],["Pistas","pista","extra"],["Voto","debate","voto","empate"],["Final","adivina"]],
  "bomba-de-palabras":[["Categoría","prepara"],["Pase","bomba"],["Vidas","rescate"],["Final"]],
  "cuanto-me-conoces":[["Predicción","secreto","predice","confirma"],["Escritura","escribe"],["Voto","publica","adivina"],["Puntos","revela","autoria"]],
  "palabra-prohibida":[["Equipos","listo"],["Carta"],["Pistas","describe"],["Cambio"]],
  charadas:[["Grupo"],["Turno","listo","duracion"],["Puntos","actuar"]],
  "dibuja-y-adivina":[["Palabra","listo","elegir"],["Dibujo","dibujar"],["Aciertos","cuadro"],["Galería"]],
  "quien-soy":[["Identidad","escribir","listo"],["Preguntas","preguntar"],["Resultado","identidad"]]
};
export function pasosMesa(id, v, guia) {
  if (v.fin) return;
  let pasos=rutas[id];
  if (!pasos) {
    if (!etapas[id] || !guia?.pasos || v.clock || v.fase==="bomba") return;
    pasos=etapas[id].map(([titulo,...fases],i)=>[titulo,guia.pasos[i],...fases]);
    if (id==="cuanto-me-conoces" && v.fase!=="inicio") {
      pasos = ["escribe","publica","adivina","autoria"].includes(v.fase) ?
        pasos.slice(1) : [
          ["Secreto","El protagonista elige una respuesta en privado.","secreto"],
          ["Predicciones","El resto predice su elección. Pueden pasar.","predice"],
          ["Puntos","El protagonista revela la respuesta. Cada acierto suma un punto.","confirma","revela"]
        ];
    }
    if (id==="dibuja-y-adivina") pasos[2][1]="Si hay chat, escribe tu respuesta. Acertar antes da más puntos. Si juegan por voz, avisen al dibujante.";
  }
  const indice=pasos.findIndex(p=>p.slice(2).includes(v.fase));
  const mesa=v.escena?.mesa ?? (["mentir","cantidad"].includes(v.fase)?2:null);
  return {pasos,indice,ejemplo:mesas[mesa]};
}
export function guiaMesa(id, v, guia) {
  const ruta=pasosMesa(id,v,guia);
  if (!ruta) return;
  const {pasos,indice,ejemplo}=ruta;
  const boton=el("summary",{"aria-label":indice<0?"Cómo jugar":"Cómo jugar. Paso actual: "+pasos[indice][0]},el("b",{"aria-hidden":"true"},"?"),"Cómo jugar");
  const ayuda=el("details",{class:"ayuda-turno"},boton);
  if (indice>=0) {
    boton.prepend(el("span",{class:"pasos-turno"},...pasos.map(([titulo],i)=>
      el("span",{"aria-current":i===indice?"step":null},titulo))));
  }
  if (ejemplo) ayuda.append(el("p",{class:"ejemplo-mesa"},ejemplo));
  ayuda.append(el("ol",{},...pasos.map(([titulo,texto],i)=>
    el("li",{"aria-current":i===indice?"step":null},el("strong",{},titulo+". "),texto))));
  return ayuda;
}
export function relevo(fase,id) {
  if(id==="dibuja-y-adivina" && fase==="elegir") return "Escoge a solas una de las tres palabras. Al tocarla empieza el reloj.";
  if(id==="el-impostor" && fase==="voto") return "Vota sin mostrar tu elección. Tu nombre no aparece entre las opciones.";
  if(id==="cuanto-me-conoces" && fase==="predice") return "Intenta adivinar la respuesta del protagonista. Cada acierto vale un punto.";
  return ({
    declarar:"Descubre tu rol sin que nadie mire. No lo digas en voz alta.",
    acusar:"Sigue las instrucciones en privado sin revelar tu rol.",
    buzon:"Puedes escribir una pregunta anónima o pasar en secreto.",
    elegir:"Lee a solas y elige a alguien sin decir la pregunta.",
    mentir:"Mira tu dado en secreto. El grupo solo conocerá tu jugada."
  })[fase];
}
export function continuarPrivado(antes, v) {
  if (!antes?.privado || !antes.actor || !v.privado || !v.actor ||
      v.turn!==antes.turn || v.rev!==antes.rev+1) return false;
  return ({acusar:"detectar",mentir:"cantidad",cantidad:"mentir"})[antes.fase]===v.fase;
}

// Quien mira la partida necesita saber qué está decidiendo la otra persona.
export function paraPublico(v) {
  if (v.actor || v.privado) return v;
  switch (v.fase) {
    case "fichas":
      return {...v,title:"Turno de "+v.name,note:v.escena.mesa===4?"Puede arriesgar todo su saldo o conservarlo.":"Al terminar la mesa se actualiza el saldo de todos."};
    case "color":
      return {...v,title:v.name+" apuesta "+v.escena.monto,note:"Rojo y negro devuelven el doble. Cero devuelve 36 veces la apuesta."};
    case "veintiuno":
      return {...v,note:"Puede pedir otra carta o plantarse. La banca pide hasta 17."};
    case "decidir":
      return {...v,note:v.name+" puede aceptar el resultado o gastar su comodín. La segunda tirada es definitiva."};
    case "autor":
      return {...v,note:"¿Quién escribió esta pista? "+v.name+" suma 1 punto si acierta."};
    default: return v;
  }
}
