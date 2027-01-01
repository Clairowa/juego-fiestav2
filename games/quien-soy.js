import { empezar, avanzar, panel, final, carta } from "./express.js?v=20.3.0";
function vista(s) {
  const nombre=s.names[s.i];
  if (s.phase==="inicio") return {title:"¿Quién pone las identidades?",buttons:["Al azar","Entre amigos"]};
  if (s.phase==="fin") return final(s);
  if (s.phase==="escribir") return {privado:true,title:"Elige para "+s.names[s.round],
    campo:"Personaje, objeto o animal",buttons:["Guardar en secreto","Usar carta al azar"]};
  if (s.phase==="listo") return {title:nombre+" adivina",panel:panel(s),
    note:s.online ? "Pregunta en voz alta. El grupo responde sí o no." : "Apoya el celular en tu frente con la pantalla hacia el grupo. Otra persona toca Empezar. Pregunta cosas como «¿soy un animal?».",
    buttons:["Empezar 60 s"]};
  const identidad=s.elegida || carta(s);
  if (s.phase==="identidad") return {title:identidad,efecto:{puntos:s.acierto ? 1 : 0},
    note:s.acierto ? "¡Un punto para "+nombre+"!" : "Sin punto esta vez",panel:panel(s),buttons:["Continuar"]};
  return {title:s.online ? "¿Quién soy?" : identidad, privado:s.online, tituloPublico:identidad, publico:"Responde sí o no.",
    note:s.online ? "Haz preguntas de sí o no por voz." : "Responde sí o no. Si acierta, toca Adiviné.",clock:s.end,duracion:60,
    buttons:["Adiviné","Pasar"]};
}
function preparar(s) {
  if (s.amigos && s.phase!=="fin") {
    s.phase="escribir";
    s.i=(s.round+1)%s.names.length;
  }
}
function cerrar(s,acierto) {
  if (acierto) s.points[s.i]++;
  s.acierto=acierto;
  s.end=0;
  s.phase="identidad";
}
function actuar(s,a,t,now) {
  switch(s.phase) {
    case "inicio": empezar(s); s.amigos=!!a; preparar(s); break;
    case "escribir":
      if (!a && t.length>40) return "Usa hasta 40 caracteres.";
      s.elegida=a ? "" : t;
      s.i=s.round; s.phase="listo"; break;
    case "listo": s.phase="preguntar"; s.end=now+60000; break;
    case "preguntar": cerrar(s,!a); break;
    case "identidad": s.pos++; delete s.elegida; avanzar(s); preparar(s); break;
  }
}
function ofrecidas(antes, s) {
  return antes.phase==="listo" && s.phase==="preguntar" && !s.elegida
    ? [s.deck[s.pos%s.deck.length]] : [];
}
export default {vista,actuar,ofrecidas,tiempo:s=>cerrar(s,false)};
