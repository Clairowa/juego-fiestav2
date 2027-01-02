import { estado, cargarListaLocal } from "./state.js?v=20.5.0";
import { el } from "./dom.js?v=20.5.0";

// La imagen solo recibe los rótulos finales elegidos para compartir.
export function podio(panel) {
  if(!panel?.valores || panel.tipo==="vidas") return [];
  const nombres=panel.equipos?["Sol","Luna"]:panel.nombres;
  const orden=panel.valores.map((p,i)=>({nombre:nombres[i],p})).sort((a,b)=>b.p-a.p);
  return orden.slice(0,3).map(({nombre,p})=>(1+orden.findIndex(x=>x.p===p))+". "+nombre+" · "+p+(panel.unidad?" "+panel.unidad:p===1?" punto":" puntos"));
}

export function recuerdos(juego,titulo,filas,grupo) {
  const resumen=compartir(juego,titulo,filas);
  if(!grupo?.length)return resumen;
  const foto=el("button",{type:"button",class:"btn sec foto-grupo"},"Foto del grupo");
  foto.onclick=async()=>{
    foto.disabled=true;
    try {
      const { fotoGrupal }=await import("./tarjeta-final.js?v=20.5.0");
      if(foto.isConnected) await fotoGrupal(juego,grupo,foto);
    } catch { foto.textContent="Reintentar foto"; }
    finally {foto.disabled=false;}
  };
  return el("div",{class:"recuerdos"},foto,resumen);
}
export function compartir(juego,titulo,filas=[]) {
  const b=el("button",{type:"button",class:"btn sec compartir-final"},"Compartir resumen");
  b.onclick=async()=>{
    b.disabled=true;
    try {
      const { tarjeta }=await import("./tarjeta-final.js?v=20.5.0");
      if(b.isConnected) tarjeta(juego,titulo,filas.slice(0,3),b);
    } catch { b.textContent="Reintentar resumen"; }
    finally { b.disabled=false; }
  };
  return b;
}

// Se guarda un resumen por modalidad en la pestaña, incluso si el navegador
// solo permite usar memoria. El catálogo puede consultarlo sin cargar la partida.
const memoria = new Map();
const espacio = sala => sala ? "fp-noche-sala" : "fp-noche-local";
export const claveNoche = (sala, lista) => JSON.stringify([sala, lista.map(j => j.nombre).sort()]);

const contador = valor => Number.isSafeInteger(valor) && valor >= 0;
function cifrasValidas(c) {
  return contador(c?.victorias) && Object.values(c).every(contador);
}

export function leerNoche(sala = "") {
  const k = espacio(sala);
  if (memoria.has(k)) return memoria.get(k);
  try {
    const n = JSON.parse(sessionStorage.getItem(k));
    if (typeof n?.cerrada === "string") return n;
    if (!contador(n?.partidas) || !n.partidas || typeof n.ultima !== "string" ||
        !contador(n.unanimes) || !contador(n.empates) || !Array.isArray(n.juegos) || !n.juegos.length ||
        !Array.isArray(n.nombres) || !n.nombres.length || !n.nombres.every(nombre => typeof nombre === "string") ||
        !Array.isArray(n.cifras) || n.nombres.length !== n.cifras.length || !n.cifras.every(cifrasValidas)) return null;
    return n;
  } catch { return null; }
}

export function guardarNoche(sala, n) {
  const k = espacio(sala);
  memoria.set(k,n);
  try { sessionStorage.setItem(k,JSON.stringify(n)); } catch {}
}

export function listaDeLaNoche() {
  return estado.local?.jugadores ?? cargarListaLocal() ?? [];
}

export function nocheLocal() {
  const n = leerNoche();
  if (!n?.partidas) return null;
  const lista = listaDeLaNoche();
  if (!lista.every(j => typeof j?.nombre === "string") || claveNoche("",lista) !== n.clave) return null;
  return n;
}
