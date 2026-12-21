import { lienzo } from "../js/lienzo.js?v=19.8.0";
import { empezar, avanzar, panel, final, carta } from "./express.js?v=19.8.0";

function vista(s) {
  switch(s.phase) {
    case "inicio": return {title:"¡A dibujar!",note:"Sin letras ni números. Adivinen en voz alta. Quien dibuja marca el acierto.",buttons:["Jugar"]};
    case "listo": return {title:s.names[s.i]+" dibuja",panel:panel(s),note:"Elige una de tres palabras sin que te vean.",buttons:["Elegir palabra"]};
    case "elegir": return {privado:true,title:"Elige en secreto",buttons:[0,1,2].map(i=>carta(s,i))};
    case "dibujar": {
      const palabra=carta(s,s.opcion);
      return {title:s.online ? palabra : "¡Adivinen!",privado:s.online,tituloPublico:"¿Qué está dibujando?",publico:"¡Adivinen en voz alta!",
        clock:s.end,duracion:60,trazos:s.trazos,pistas:[palabra.length, palabra[0]],
        buttons:["Acierto","Pasar","Deshacer","Trazo"]};
    }
    case "cuadro": return {title:carta(s,s.opcion),trazos:s.trazos,efecto:{puntos:s.premio},note:s.premio ? "+"+s.premio+" para "+s.names[s.i] : "Sin puntos",buttons:["Continuar"]};
    case "fin": return {...final(s),galeria:s.galeria};
  }
}
function cerrar(s,premio) {
  s.premio=premio;
  s.points[s.i]+=premio;
  s.end=0;
  s.phase="cuadro";
}
function actuar(s,a,t,now) {
  switch(s.phase) {
    case "inicio": empezar(s); s.galeria=[]; break;
    case "listo": s.phase="elegir"; break;
    case "elegir": s.opcion=a; s.trazos=[]; s.phase="dibujar"; s.end=now+60000; break;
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
      s.pos+=3;
      avanzar(s);
  }
}
function ofrecidas(antes, s) {
  if (s.phase !== "elegir" || antes.phase === "elegir") return [];
  return [0,1,2].map(i => s.deck[(s.pos+i)%s.deck.length]);
}
export default {lienzo,vista,actuar,ofrecidas,tiempo:s=>cerrar(s,0)};
