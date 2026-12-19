import { empezar, avanzar, panel, final, carta } from "./express.js?v=18.0.0";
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
export function inclinacionLateral({gamma,beta},angulo) {
  const giro=(angulo+360)%360;
  const eje=giro===90 || giro===270 ? beta : gamma;
  if(!Number.isFinite(eje)) return null;
  return giro===270 || giro===180 ? -eje : eje;
}
function gestos(tarjeta,pulsar) {
  let inicio,activo=true;
  tarjeta.onpointerdown=e=>{
    if(!e.isPrimary || e.target.closest("button")) return;
    inicio={id:e.pointerId,x:e.clientX,y:e.clientY};
    tarjeta.setPointerCapture(e.pointerId);
  };
  tarjeta.onpointercancel=e=>{if(inicio?.id===e.pointerId) inicio=null;};
  tarjeta.onpointerup=e=>{
    if(inicio?.id!==e.pointerId) return;
    const dx=e.clientX-inicio.x, dy=e.clientY-inicio.y;
    inicio=null;
    if(Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)) pulsar(dx>0 ? 0 : 1);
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
    const angulo=window.screen.orientation?.angle ?? window.orientation ?? 0;
    if(angulo!==estado.angulo) {estado.listo=false; estado.angulo=angulo;}
    const lado=inclinacionLateral(e,angulo);
    if(lado===null || document.hidden || !tarjeta.isConnected) return;
    if(Math.abs(lado)<15) estado.listo=true;
    if(estado.listo && Math.abs(lado)>42) {
      estado.listo=false;
      pulsar(lado>0 ? 0 : 1);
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
      if(activo) { estado.listo=false; estado.usar=!estado.usar; aplicar(); }
    } catch { boton.textContent="Sin sensor · usa los botones"; }
  };
  aplicar();
  return ()=>{activo=false;window.removeEventListener("deviceorientation",girar);};
}
export default {vista,actuar,tiempo,gestos};
