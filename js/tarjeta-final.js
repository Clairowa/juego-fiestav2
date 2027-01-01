import { figure } from "./figuras.js?v=20.4.0";
import { decode, colors } from "./portrait.js?v=20.4.0";
import { desdeSala } from "./characters.js?v=20.4.0";
import { el } from "./dom.js?v=20.4.0";

export function tarjeta(juego,titulo,filas,origen) {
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
  presentar(c,origen,"fiesta-party.png","Vista previa del resumen");
}

// Una fila incompleta va centrada. No se envían roles, turnos ni respuestas.
export function encuadre(n){
  const columnas=n<=3?n:n<=4?2:n<=9?3:n<=12?4:5;
  const filas=Math.ceil(n/columnas);
  const paso=Math.min(444,1000/columnas);
  const alto=paso*1.38;
  return {alto:Math.ceil(261+filas*alto),fichas:Array.from({length:n},(_,i)=>{
    const fila=Math.floor(i/columnas);
    const ancho=Math.min(columnas,n-fila*columnas);
    return {x:540+paso*(i%columnas-(ancho-1)/2),y:187+alto*fila,paso};
  })};
}
async function imagen(sel) {
  // SVG autocontenido de catálogo sin interpolar nombres. Un solo bitmap a la vez.
  const xml=figure(sel).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="408" height="537" ');
  const url=URL.createObjectURL(new Blob([xml],{type:"image/svg+xml"}));
  try {
    const img=new Image();
    img.src=url;
    await img.decode();
    return img;
  } finally {URL.revokeObjectURL(url);}
}
export async function fotoGrupal(juego,grupo,origen) {
  const {alto,fichas}=encuadre(grupo.length);
  const c=el("canvas",{width:1080,height:alto,"aria-label":"Foto del grupo de "+juego});
  const ctx=c.getContext("2d");
  const tema=getComputedStyle(document.documentElement);
  const tono=k=>tema.getPropertyValue("--"+k).trim();
  function marco(x,y,w,h,r,relleno) {
    ctx.beginPath();ctx.roundRect(x-w/2,y,w,h,r);
    ctx.fillStyle=relleno;ctx.fill();ctx.strokeStyle=tono("linea");ctx.lineWidth=6;ctx.stroke();
  }
  function nombre(t,x,y,tam,ancho,tinta="texto"){
    ctx.fillStyle=tono(tinta);ctx.font=tam+"px PartyTitle, sans-serif";
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(t,x,y,ancho);
  }
  await document.fonts.ready;
  ctx.fillStyle=tono("bg");ctx.fillRect(0,0,c.width,c.height);
  marco(540,24,984,127,32,tono("linea"));
  marco(540,16,984,127,32,tono("sun"));
  nombre("FIESTA PARTY",298,87,64,438,"sobre-color");
  marco(771,40,468,78,35,tono("panel"));
  nombre(juego,771,84,43,422);
  for(const [i,{x,y,paso:w}] of fichas.entries()){
    if(!origen.isConnected)return;
    const {name,personaje}=grupo[i];
    const sel=desdeSala(personaje);
    const fondo=colors[decode(sel).bg];
    const img=await imagen(sel);
    marco(x,y+7,w*.92,w*1.29,28,tono("linea"));
    marco(x,y,w*.92,w*1.29,28,fondo);
    ctx.drawImage(img,x-.392*w,y+.01*w,w*.784,w*1.032);
    marco(x,y+1.03*w,w*.82,w*.215,24,tono("panel"));
    nombre(name,x,y+w*1.145,Math.min(w*.139,48),w*.74);
  }
  if(!origen.isConnected)return;
  nombre("✦   "+grupo.length+" en la mesa   ✦",540,alto-43,35,940);
  presentar(c,origen,"fiesta-grupo.png","Foto del grupo");
}

function presentar(c,origen,archivo,etiqueta) {
  const dialogo=el("dialog",{class:"vista-resumen","aria-label":etiqueta});
  const cerrar=el("button",{class:"btn sec",type:"button"},"Cerrar");
  const guardar=el("a",{class:"btn play",download:archivo},"Guardar imagen");
  const aviso=el("small",{role:"status"},"Revisa los nombres antes de compartir.");
  dialogo.append(c,aviso,cerrar);
  cerrar.onclick=()=>dialogo.close();
  let url;
  // Si el móvil retrocede de pantalla, retira también la vista previa.
  const salir=()=>dialogo.close();
  const cambio=new MutationObserver(()=>{if(!origen.isConnected)salir();});
  cambio.observe(document.getElementById("app"),{subtree:true,childList:true});
  window.addEventListener("popstate",salir);
  dialogo.onclose=()=>{
    cambio.disconnect();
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
    if(!navigator.canShare || !navigator.share || typeof File==="undefined")return;
    const files=[new File([blob],archivo,{type:"image/png"})];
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
