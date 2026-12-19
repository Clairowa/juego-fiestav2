import { empezar, avanzar, panel, final, carta } from "./express.js?v=17.0.0";
function vista(s) {
  if (s.phase==="inicio") return {title:"¿Cómo jugamos?",note:"Actúa sin hablar. Tu grupo adivina en voz alta. A distancia usen videollamada.",
    buttons:s.names.length>=4 ? ["Individual","Sol y Luna"] : ["Individual"]};
  if (s.phase==="duracion") return {title:"Tiempo por turno",buttons:["30 s","60 s","90 s"]};
  if (s.phase==="fin") return final(s);
  if (s.phase==="listo") return {title:s.names[s.i]+" actúa",panel:panel(s),
    note:"Solo quien actúa mira la carta. Desliza a la derecha para acertar o a la izquierda para pasar.",
    buttons:["Empezar "+s.segundos+" s"]};
  return {title:carta(s),privado:true,clock:s.end,duracion:s.segundos,efecto:{racha:s.racha},panel:panel(s),
    note:"← Pasar · Racha "+s.racha+" · Acierto →",publico:"¡Adivinen la mímica! · Racha "+s.racha,
    buttons:["Acierto","Pasar"]};
}
function actuar(s,a,t,now) {
  if (s.phase==="inicio") { empezar(s,a===1); s.phase="duracion"; return; }
  if (s.phase==="duracion") { s.segundos=30*(a+1); s.phase="listo"; return; }
  if (s.phase==="listo") { s.end=now+s.segundos*1000; s.phase="actuar"; s.racha=0; return; }
  if (!a) s.points[s.teams ? s.round%2 : s.i]++;
  s.racha=a ? 0 : s.racha+1;
  s.pos++;
}
function tiempo(s) { s.pos++; avanzar(s); }

// La inclinación solo se activa durante el turno y con consentimiento.
const inclinacion=new WeakMap();
function gestos(tarjeta,pulsar) {
  let x,activo=true;
  tarjeta.onpointerdown=e=>{ if(e.target.closest("button")) return; x=e.clientX; tarjeta.setPointerCapture(e.pointerId); };
  tarjeta.onpointerup=e=>{
    if(!e.target.closest("button") && Math.abs(e.clientX-x)>65) pulsar(e.clientX>x ? 0 : 1);
  };
  const D=window.DeviceOrientationEvent;
  if (!D) return;
  const caja=tarjeta.parentElement;
  const boton=document.createElement("button");
  boton.className="btn sec";
  tarjeta.append(boton);
  const estado=inclinacion.get(caja) || {usar:false};
  inclinacion.set(caja,estado);
  function girar(e) {
    if(e.gamma==null || document.hidden || !tarjeta.isConnected) return;
    if(Math.abs(e.gamma)<15) estado.listo=true;
    if(estado.listo && Math.abs(e.gamma)>42) {
      estado.listo=false;
      pulsar(e.gamma>0 ? 0 : 1);
    }
  }
  function aplicar() {
    boton.textContent=estado.usar ? "Desactivar inclinación" : "Usar inclinación";
    if(estado.usar) window.addEventListener("deviceorientation",girar);
    else window.removeEventListener("deviceorientation",girar);
  }
  boton.onclick=async()=>{
    try {
      if(!estado.usar && D.requestPermission && await D.requestPermission()!=="granted") throw Error();
      if(activo) { estado.usar=!estado.usar; aplicar(); }
    } catch { boton.textContent="Sin sensor · usa los botones"; }
  };
  aplicar();
  return ()=>{activo=false;window.removeEventListener("deviceorientation",girar);};
}
export default {vista,actuar,tiempo,gestos};
