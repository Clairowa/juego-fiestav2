import { el, conSvg } from "./dom.js?v=18.2.0";
import { figure, modes, icon, banderas } from "./figuras.js?v=18.2.0";
import { gestosSala, expulsar } from "./rooms.js?v=18.2.0";

export function salaViva(codigo,uid,contexto,invitar,anunciar) {
  const gente=new Map(), lista=el("div",{class:"reparto"});
  const escenario=el("div",{class:"escena-sala vivo"},conSvg("div",{class:"banderas"},banderas),lista);
  const barra=el("div",{class:"humores","aria-label":"Reacciones de tu personaje"});
  const nota=el("small",{role:"status"},"Toca tu personaje para reaccionar");
  const zona=el("section",{class:"sala-viva"},escenario,barra,nota);
  const inv=el("button",{class:"invitar-vivo",type:"button"},el("b",{},"+"),"Invitar");
  inv.onclick=invitar;
  let ultimo=0,local=false;
  function desconectado(){
    local=true;
    nota.textContent="Reacciones solo en este dispositivo";
  }
  function mostrar(id,k,burbuja=true){
    const f=gente.get(id);
    if(!f?.online || !modes[k])return;
    clearTimeout(f.timer);
    const [clase,,,,texto]=modes[k];
    f.b.className="persona "+clase;
    f.b.firstChild.replaceWith(conSvg("span",{},figure(f.sel,k,f.host)));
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
  function opciones(j){
    const d=el("dialog",{class:"vista-resumen"});
    const cerrar=el("button",{class:"btn sec"},"Cancelar");
    const quitar=el("button",{class:"btn play"},"Expulsar a "+j.name);
    cerrar.onclick=()=>d.close();
    quitar.onclick=()=>{d.close();expulsar(codigo,j.uid).catch(()=>anunciar("No se pudo expulsar."));};
    d.append(el("h2",{},"¿Sacar de la sala?"),quitar,cerrar);
    d.onclose=()=>d.remove();
    zona.append(d);d.showModal();
  }
  function pintar(est,max){
    const grupo=est.jugadores, n=grupo.length;
    const cols=n<=2?2:n<=6?3:n<=12?4:5;
    lista.style.setProperty("--cols",cols);
    lista.classList.toggle("densa",n>6);
    inv.remove();
    for(const [id,f] of gente) if(!grupo.some(j=>j.uid===id)){
      clearTimeout(f.timer);
      gente.delete(id);
      f.b.remove();
    }
    grupo.forEach((j,i)=>{
      const host=j.uid===est.meta.host, propio=j.uid===uid;
      const clave=JSON.stringify([j.character,j.name,j.online,host,est.esAnfitrion]);
      let f=gente.get(j.uid);
      if(f?.clave!==clave){
        const entra=!f?.online && j.online;
        clearTimeout(f?.timer);
        f?.b.remove();
        const base=conSvg("span",{},figure(j.character,-1,host));
        const b=el("button",{type:"button",class:"persona",style:"--lag:-"+(i*.63+.8)+"s",
          "aria-label":j.name+(host?", anfitrión":"")+(propio?", tú":est.esAnfitrion?", administrar":"")+(j.online?"":", sin conexión")},
          base,el("span",{class:"placa"+(propio?" propia":"")},j.name+(propio?" · Tú":"")));
        if(!j.online) b.append(el("small",{},"Sin conexión"));
        b.onclick=()=>propio ? reaccion(Math.floor(Math.random()*modes.length)) :
          est.esAnfitrion ? opciones(j) : mostrar(j.uid,0);
        f={b,base,clave,sel:j.character,host,online:j.online};
        gente.set(j.uid,f);
        if(entra) mostrar(j.uid,0,!propio && n<=6);
      }
      if(lista.children[i]!==f.b) lista.insertBefore(f.b,lista.children[i]||null);
    });
    if(n<max && n%cols) lista.append(inv);
    if(!local) nota.textContent=est.esAnfitrion && n>1?"Toca tu personaje para reaccionar u otro para administrarlo.":"Toca tu personaje para reaccionar.";
  }
  const pausa=setInterval(()=>{
    if(document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const ids=[...gente.keys()];
    const id=ids[Math.floor(Math.random()*ids.length)];
    if(gente.get(id)?.b.className==="persona")mostrar(id,Math.random()<.5?8:0,false);
  },13500);
  contexto.alSalir(()=>{
    clearInterval(pausa);canal.cerrar();
    for(const f of gente.values())clearTimeout(f.timer);
  });
  return {zona,pintar};
}
