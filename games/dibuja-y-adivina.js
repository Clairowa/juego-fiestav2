import { recibirIntentos, premioIntento } from "./adivinar.js?v=20.5.0";
import { eventoMesa } from "../js/eventos-mesa.js?v=20.5.0";
import { lienzo, chatDibujo } from "../js/lienzo.js?v=20.5.0";
import { empezar, avanzar, panel, final, carta } from "./express.js?v=20.5.0";

function vista(s) {
  switch(s.phase) {
    case "inicio": return {title:"¡A dibujar!",note:s.escrito
      ? "Escribe lo que ves. El primer acierto vale "+premioIntento(s.names.length,0)+" puntos. Cada puesto siguiente vale uno menos y cada acierto recorta 5 s. Dibuja sin letras ni números."
      : "Partida por voz. Adivinen en voz alta. Quien dibuja marca el acierto. Sin letras ni números.",buttons:["Jugar"]};
    case "listo": return {title:s.names[s.i]+" dibuja",panel:panel(s),note:"Elige una de tres palabras sin que te vean.",buttons:["Elegir palabra"]};
    case "elegir": return {privado:true,title:"Elige qué dibujar",note:"Toca una palabra para iniciar los 60 s. Dibuja sin letras ni números.",buttons:[0,1,2].map(i=>carta(s,i))};
    case "dibujar": {
      const palabra=carta(s,s.opcion);
      return {title:s.online ? palabra : "¡Adivinen!",privado:s.online,tituloPublico:"¿Qué está dibujando?",publico:s.chat ? undefined : "¡Adivinen en voz alta!",
        chat:s.chat && {inicio:s.chat.inicio, mensajes:s.chat.mensajes, aciertos:s.chat.aciertos,
          total:s.names.length-1, siguiente:premioIntento(s.names.length,s.chat.aciertos.length)},
        clock:s.end,duracion:60,trazos:s.trazos,pistas:[palabra.length, palabra[0]],
        buttons:[s.chat ? null : "Acierto",s.chat?.aciertos.length ? null : "Pasar","Deshacer","Trazo"]};
    }
    case "cuadro": return {reparto:s.reparto,title:carta(s,s.opcion),trazos:s.trazos,efecto:{puntos:s.premio},note:s.premio ? "+"+s.premio+" para "+s.names[s.i] : "Sin puntos",buttons:["Continuar"]};
    case "fin": return {...final(s),galeria:s.galeria};
  }
}
function cerrar(s,premio) {
  if (s.chat) {
    s.premio = s.chat.premio || 0;
    s.reparto = s.chat.aciertos.map(({nombre,puntos}) => ({nombre,puntos}));
    delete s.chat;
  } else {
    s.premio=premio;
    s.points[s.i]+=premio;
  }
  s.end=0;
  s.phase="cuadro";
}
function actuar(s,a,t,now) {
  switch(s.phase) {
    case "inicio": empezar(s); s.galeria=[]; break;
    case "listo": s.phase="elegir"; break;
    case "elegir":
      s.opcion=a; s.trazos=[]; s.phase="dibujar"; s.end=now+60000;
      if (s.escrito) s.chat = { inicio:now, mensajes:[], aciertos:[] };
      break;
    case "dibujar":
      if (a===3) {
        if (!/^[0-4](?:[A-Za-z0-9_-]{2}){1,39}$/.test(t)) return "Trazo inválido.";
        if (s.trazos.length>=80) return "Lienzo lleno. Deshaz un trazo.";
        s.trazos.push(t);
      } else if (a===2) s.trazos.pop();
      else cerrar(s,a ? 0 : Math.ceil((s.end-now)/20000));
      break;
    case "cuadro":
      s.galeria.push({nombre:s.names[s.i],palabra:carta(s,s.opcion),trazos:s.trazos});
      delete s.trazos;
      delete s.reparto;
      s.pos+=3;
      avanzar(s);
  }
}
function ofrecidas(antes, s) {
  if (s.phase !== "elegir" || antes.phase === "elegir") return [];
  return [0,1,2].map(i => s.deck[(s.pos+i)%s.deck.length]);
}
function intentos(s, pendientes, ahora = Date.now()) {
  const next = recibirIntentos(s, pendientes, carta(s,s.opcion));
  // Mientras se dibuja, la revisión solo confirma trazos, nunca mensajes.
  if (next.chat && next.chat.aciertos.length === s.names.length - 1) {
    cerrar(next, 0);
    next.rev++;
    if (s.eventos) next.eventos = structuredClone(s.eventos);
    eventoMesa(s, next, ahora);
  }
  return next;
}
export default {lienzo,chatDibujo,vista,actuar,ofrecidas,intentos,tiempo:s=>cerrar(s,0)};
