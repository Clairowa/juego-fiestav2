import { el } from "./dom.js?v=19.7.0";

export function tarjeta(juego,titulo,filas) {
  const dialogo=el("dialog",{class:"vista-resumen","aria-label":"Vista previa del resumen"});
  const c=el("canvas",{width:900,height:1000});
  const ctx=c.getContext("2d");
  const tema=getComputedStyle(document.documentElement);
  const color=x=>tema.getPropertyValue("--"+x).trim();
  function bloque(y,h,fondo) {
    ctx.beginPath();ctx.roundRect(50,y,800,h,34);
    ctx.fillStyle=color(fondo);ctx.fill();
    ctx.lineWidth=7;ctx.strokeStyle=color("linea");ctx.stroke();
  }
  function texto(t,y,tam,tinta="texto") {
    ctx.font=tam+"px PartyTitle, sans-serif";
    ctx.textAlign="center";ctx.fillStyle=color(tinta);
    ctx.fillText(t,450,y,720);
  }
  ctx.fillStyle=color("bg");ctx.fillRect(0,0,c.width,c.height);
  bloque(55,165,"sun");
  texto("FIESTA PARTY",167,88,"sobre-color");
  texto(juego,340,62);
  bloque(400,155,"mint");
  texto(titulo,502,58,"sobre-color");
  filas.forEach((t,i)=>{bloque(600+i*124,102,"panel");texto(t,668+i*124,46);});
  const cerrar=el("button",{class:"btn sec",type:"button"},"Cerrar");
  const guardar=el("a",{class:"btn play",download:"fiesta-party.png"},"Guardar imagen");
  const aviso=el("small",{role:"status"},"Revisa los nombres antes de compartir.");
  dialogo.append(c,aviso,cerrar);
  cerrar.onclick=()=>dialogo.close();
  let url;
  // Si el móvil retrocede de pantalla, retira también la vista previa.
  const salir=()=>dialogo.close();
  window.addEventListener("popstate",salir);
  dialogo.onclose=()=>{
    window.removeEventListener("popstate",salir);
    if(url) URL.revokeObjectURL(url);
    dialogo.remove();
  };
  document.body.append(dialogo);
  dialogo.showModal();
  c.toBlob(blob=>{
    if(!dialogo.open) return;
    if(!blob){aviso.textContent="No se pudo crear la imagen.";return;}
    guardar.href=url=URL.createObjectURL(blob);
    cerrar.before(guardar);
    const files=[new File([blob],"fiesta-party.png",{type:"image/png"})];
    if(navigator.canShare?.({files})) {
      const enviar=el("button",{class:"btn play",type:"button"},"Compartir imagen");
      enviar.onclick=async()=>{
        try { await navigator.share({files}); }
        catch(e) { if(e.name!=="AbortError") aviso.textContent="Guarda la imagen para enviarla."; }
      };
      guardar.before(enviar);
    }
  });
}
