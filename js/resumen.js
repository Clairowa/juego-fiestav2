import { el } from "./dom.js?v=17.3.0";

// La imagen solo recibe los rótulos finales elegidos para compartir.
export function podio(panel) {
  if(!panel?.valores || panel.tipo==="vidas") return [];
  const nombres=panel.equipos?["Sol","Luna"]:panel.nombres;
  const orden=panel.valores.map((p,i)=>({nombre:nombres[i],p})).sort((a,b)=>b.p-a.p);
  return orden.slice(0,3).map(({nombre,p})=>(1+orden.findIndex(x=>x.p===p))+". "+nombre+" · "+p+(p===1?" punto":" puntos"));
}

export function compartir(juego,titulo,filas=[]) {
  const b=el("button",{type:"button",class:"btn sec compartir-final"},"Compartir resumen");
  b.onclick=async()=>{
    b.disabled=true;
    try {
      const { tarjeta }=await import("./tarjeta-final.js?v=17.3.0");
      if(b.isConnected) tarjeta(juego,titulo,filas.slice(0,3));
    } catch { b.textContent="Reintentar resumen"; }
    finally { b.disabled=false; }
  };
  return b;
}
