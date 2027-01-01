import { el, conSvg } from "./dom.js?v=20.4.0";
import { fichaEstilo } from "./estilos.js?v=20.4.0";
import { decode } from "./portrait.js?v=20.4.0";
import { desdeSala } from "./characters.js?v=20.4.0";
import { sello } from "./insignias.js?v=20.4.0";
import { actitud, gestoPropio, figure, modes, icon, banderas } from "./figuras.js?v=20.4.0";
import { gestosSala, expulsar } from "./rooms.js?v=20.4.0";

export function salaViva(codigo,uid,contexto,invitar,anunciar) {
  const gente=new Map(), lista=el("div",{class:"reparto"});
  const escenario=el("div",{class:"escena-sala vivo"},conSvg("div",{class:"banderas"},banderas),lista);
  const barra=el("div",{class:"humores","aria-label":"Reacciones de tu personaje"});
  const nota=el("small",{role:"status"},"Toca tu personaje para reaccionar");
  const miFicha=el("button",{class:"mi-ficha",type:"button"},"Mi ficha");
  const zona=el("section",{class:"sala-viva"},escenario,barra,el("div",{class:"pie-escena"},nota,miFicha));
  const inv=el("button",{class:"invitar-vivo",type:"button"},el("b",{},"+"),"Invitar");
  inv.onclick=invitar;
  let ultimo=0,local=false,ventana,primera=true;
  function desconectado(){
    local=true;
    nota.textContent="Reacciones solo en este dispositivo";
  }
  function mostrar(id,k,burbuja=true,llegada=false){
    const f=gente.get(id);
    if(!f?.online || !modes[k])return;
    clearTimeout(f.timer);
    const [clase,,,,texto]=modes[k];
    f.b.className="persona "+clase;
    f.b.firstChild.replaceWith(conSvg("span",{class:llegada?"llegada":null},figure(f.sel,k,f.host)));
    f.b.querySelector(".bubble")?.remove();
    if(burbuja) f.b.append(el("span",{class:"bubble"},texto));
    f.timer=setTimeout(()=>{
      f.b.className="persona";
      f.b.firstChild.replaceWith(f.base);
      f.b.querySelector(".bubble")?.remove();
    },2100);
  }
  const canal=gestosSala(codigo,mostrar,desconectado);
  function reaccion(k){
    mostrar(uid,k);
    if(local || Date.now()-ultimo<1100)return;
    ultimo=Date.now();
    canal.enviar(k).catch(()=>{ if(contexto.vigente()) nota.textContent="El último gesto solo se vio aquí"; });
  }
  modes.forEach(([,nombre],k)=>{
    const b=conSvg("button",{type:"button","aria-label":nombre,title:nombre},icon(k));
    b.onclick=()=>reaccion(k);
    barra.append(b);
  });
  function abrirFicha(j,admin) {
    const f=gente.get(j.uid);
    if(!f || ventana)return;
    const piezas=decode(desdeSala(f.sel)),perfil=fichaEstilo(piezas);
    // Mirar la ficha de otra persona es local. Solo cada dueño emite gestos.
    mostrar(j.uid,perfil.gesto,false);
    const d=el("dialog",{class:"ficha-amigo vivo","aria-label":"Perfil de "+j.name});
    ventana={id:j.uid,d};
    const cerrar=el("button",{type:"button",class:"cerrar-ficha","aria-label":"Cerrar perfil"},"×");
    cerrar.onclick=()=>d.close();
    const personaje=el("button",{type:"button",class:"modelo-ficha","aria-label":"Repetir entrada"});
    let restaurar;
    function animar(entrada) {
      clearTimeout(restaurar);
      const gesto=entrada ? 0 : perfil.gesto;
      restaurar=setTimeout(()=>{
        if(d.open && personaje.isConnected)personaje.replaceChildren(conSvg("span",{},figure(f.sel,-1,f.host)));
      },1800);
      personaje.replaceChildren(conSvg("span",{class:entrada?"llegada":modes[gesto][0]},figure(f.sel,gesto,f.host)));
    }
    personaje.onclick=()=>animar(true);
    animar(false);
    const etiquetas=el("div",{class:"sellos-perfil"});
    perfil.insignias.forEach(([tipo,texto])=>etiquetas.append(el("span",{},sello(tipo),texto)));
    const repetir=el("button",{type:"button",class:"btn sec"},"Ver entrada");
    repetir.onclick=personaje.onclick;
    d.append(el("header",{},el("strong",{},perfil.actitud),cerrar),
      personaje,el("h2",{},j.name),el("p",{},perfil.titulo),etiquetas,repetir);
    if(admin) {
      const quitar=el("button",{type:"button",class:"sacar"},"Expulsar de la sala");
      quitar.onclick=()=>{
        const cancelar=el("button",{type:"button",class:"btn sec"},"Cancelar");
        const confirmar=el("button",{type:"button",class:"btn play"},"Sí, expulsar");
        cancelar.onclick=()=>d.close();
        confirmar.onclick=()=>{
          d.close();
          if(gente.get(j.uid)===f && contexto.vigente())
            expulsar(codigo,j.uid).catch(()=>anunciar("No se pudo expulsar."));
        };
        d.replaceChildren(el("h2",{},"¿Sacar a "+j.name+" de la sala?"),cancelar,confirmar);
        cancelar.focus();
      };
      d.append(quitar);
    }
    d.onclose=()=>{clearTimeout(restaurar);d.remove();ventana=null;};
    zona.append(d);
    d.showModal();
  }
  function pintar(est,max){
    const grupo=est.jugadores, n=grupo.length;
    const yo=grupo.find(j=>j.uid===uid);
    miFicha.hidden=!yo;
    miFicha.onclick=()=>yo && abrirFicha(yo,false);
    const cols=n<=2?2:n<=6?3:n<=12?4:5;
    lista.style.setProperty("--cols",cols);
    lista.classList.toggle("densa",n>6);
    inv.remove();
    for(const [id,f] of gente) if(!grupo.some(j=>j.uid===id)){
      clearTimeout(f.timer);
      if(ventana?.id===id)ventana.d.close();
      gente.delete(id);
      f.b.remove();
    }
    grupo.forEach((j,i)=>{
      const host=j.uid===est.meta.host, propio=j.uid===uid;
      const clave=JSON.stringify([j.character,j.name,j.online,host,est.esAnfitrion]);
      let f=gente.get(j.uid);
      if(f?.clave!==clave){
        if(ventana?.id===j.uid)ventana.d.close();
        const entra=!f?.online && j.online && (!primera || propio || n<=6);
        clearTimeout(f?.timer);
        f?.b.remove();
        const base=conSvg("span",{},figure(j.character,-1,host));
        const b=el("button",{type:"button",class:"persona",style:"--lag:-"+(i*.63+.8)+"s",
          "aria-label":j.name+(host?", anfitrión":"")+(propio?", tú":", ver perfil")+(j.online?"":", sin conexión")},
          base,el("span",{class:"placa"+(propio?" propia":"")},j.name+(propio?" · Tú":"")));
        if(!j.online) b.append(el("small",{},"Sin conexión"));
        b.onclick=()=>propio ? reaccion(actitud(j.character)?gestoPropio(j.character):Math.floor(Math.random()*modes.length)) : abrirFicha(j,est.esAnfitrion);
        f={b,base,clave,sel:j.character,host,online:j.online};
        gente.set(j.uid,f);
        if(entra) mostrar(j.uid,0,!propio && n<=6,true);
      }
      if(lista.children[i]!==f.b) lista.insertBefore(f.b,lista.children[i]||null);
    });
    primera=false;
    if(n<max && n%cols) lista.append(inv);
    if(!local) nota.textContent=n>1?"Toca tu personaje para reaccionar u otro para ver su perfil.":"Toca tu personaje para reaccionar.";
  }
  const pausa=setInterval(()=>{
    if(ventana || gente.size>6 || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const ids=[...gente.keys()];
    const id=ids[Math.floor(Math.random()*ids.length)];
    const f=gente.get(id);
    if(f?.b.className==="persona")mostrar(id,gestoPropio(f.sel),false);
  },13500);
  contexto.alSalir(()=>{
    ventana?.d.close();
    clearInterval(pausa);canal.cerrar();
    for(const f of gente.values())clearTimeout(f.timer);
  });
  return {zona,pintar};
}
