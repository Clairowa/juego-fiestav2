import { barajar } from "../js/content-manager.js?v=20.5.0";

const cantidad = (n,singular,plural) => n+" "+(n===1?singular:plural);
const carta = s => s.deck[s.pos%s.deck.length];
function preparar(s) {
  s.i=s.turno;
  s.phase="elegir";
  // Nunca entregar una pregunta al autor. Las que sobren se descartan al cerrar.
  const k=s.buzon.findIndex(x=>x.autor!==s.i);
  s.propia=k>=0 && (s.turno%2===0 || s.buzon.length>=s.names.length-s.turno)
    ? s.buzon.splice(k,1)[0].texto : null;
  s.deMazo=!s.propia;
}
function avanzar(s) {
  if (s.deMazo) s.pos++;
  delete s.propia; delete s.cara;
  if (++s.turno===s.names.length) {
    s.phase="fin"; s.buzon=[]; s.i=0;
  } else preparar(s);
}
function vista(s) {
  const quien=s.names[s.turno];
  const pregunta=()=>s.propia || carta(s).text;
  const moneda = {tipo:"moneda",persona:s.i, origen:s.turno, nombre:quien};
  switch(s.phase) {
    case "inicio":return {title:"¿De dónde salen las preguntas?",note:"Una persona lee en secreto y señala a otra. La elegida lanza la moneda. Cara revela la pregunta y sello la oculta.",buttons:["Clásico","Sin filtro"]};
    case "buzon":return {privado:true,title:"Propón una pregunta",note:"Alguien más podrá leerla y elegir a una persona del grupo. Es opcional y anónima.",
      publico:"Todos pueden proponer una pregunta o pasar.",campo:"Ej. ¿Con quién te irías de viaje?",buttons:["Enviar al buzón","Pasar"]};
    case "elegir":return {privado:true,title:pregunta(),note:"Responde tocando un nombre. Solo tú lees la pregunta. La persona elegida lanzará la moneda.",
      tituloPublico:"¿A quién elegirá?",publico:"La moneda decidirá si se conoce la pregunta.",
      escena:{tipo:"lista", personas:true, sello:"Pregunta "+(s.turno+1)+" de "+s.names.length},
      buttons:[...s.names.map((n,i)=>i===s.i?null:n),"Pasar"]};
    case "lanzar":return {title:s.names[s.i]+", lanza la moneda",note:s.online?"Solo "+s.names[s.i]+" puede lanzar o pasar sin revelar.":"Pásale el celular a "+s.names[s.i]+". Que lance frente al grupo.",
      escena:moneda,buttons:["Lanzar moneda","Pasar sin revelar"]};
    case "girar":return {title:"¿Cara o sello?",note:"La moneda está en el aire…",escena:{...moneda,giro:true},buttons:[]};
    case "decidir":return {title:s.cara?"¡Salió cara!":"¡Salió sello!",
      note:(s.cara?"Todos podrán leer la pregunta.":"Nadie más verá la pregunta.")+" Puedes repetir una vez por partida. La segunda tirada decide.",
      escena:{...moneda,lado:s.cara?"Cara":"Sello"},buttons:[s.cara?"Mostrar la pregunta":"Guardar el secreto","Repetir · gastar comodín"]};
    case "destino":return {title:s.cara?pregunta():"Secreto bajo llave",note:s.cara?"Esa era la pregunta que respondió "+quien+".":"La pregunta se queda con "+quien+".",
      escena:{...moneda,lado:s.cara?"Cara":"Sello"},buttons:[s.turno+1===s.names.length?"Ver resumen":"Ahora lee "+s.names[s.turno+1]]};
    case "fin":return {title:"Se cerró el buzón",note:"Cada persona tuvo su turno.",
      momentos:[cantidad(s.abiertas,"revelada","reveladas"),cantidad(s.selladas,"secreto guardado","secretos guardados"),cantidad(s.names.length-s.abiertas-s.selladas,"pase","pases")]};
  }
}
function girar(s,now) {
  s.phase="girar"; s.end=now+2850;
}
function tiempo(s) {
  delete s.end;
  s.cara=Math.random()<.5;
  if (!s.usados.includes(s.i)) s.phase="decidir";
  else resultado(s);
}
function resultado(s) {
  s.phase="destino";
  if (s.cara) s.abiertas++;
  else {s.selladas++; delete s.propia;}
}
function actuar(s,a,t,now) {
  switch(s.phase) {
    case "inicio":
      s.buzon=[]; s.turno=s.abiertas=s.selladas=0; s.usados=[];
      if (a) s.phase="buzon"; else preparar(s);
      break;
    case "buzon":
      if (!a) s.buzon.push({texto:t,autor:s.i});
      if (++s.i===s.names.length) {s.buzon=barajar(s.buzon); preparar(s);}
      break;
    case "elegir":
      if (a===s.names.length) avanzar(s);
      else {s.i=a; s.phase="lanzar";}
      break;
    case "lanzar": if (a) avanzar(s); else girar(s,now); break;
    case "decidir":
      if (a) {s.usados.push(s.i); delete s.cara; girar(s,now);}
      else resultado(s);
      break;
    case "destino": avanzar(s);
  }
}
function ausencia(s,host) {
  if (s.phase==="inicio") s.i=host;
  else if (s.phase==="buzon") actuar(s,1);
  else avanzar(s);
}
export default {vista, actuar, tiempo, ausencia, ofrecidas:(_,s)=>s.phase==="elegir"&&!s.propia?[carta(s)]:[]};
