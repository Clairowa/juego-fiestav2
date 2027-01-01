import { el } from "./dom.js?v=20.3.0";

// Una coordenada por carácter. Un gesto cabe en un pedido de mesa (80 caracteres).
const escala="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
const tintas=["--texto","--lapiz-rojo","--lapiz-azul","--lapiz-oro",null];
function hoja(padre) {
  const canvas=el("canvas",{width:504,height:378,class:"papel", "aria-label":"Dibujo"});
  padre.append(canvas);
  const ctx=canvas.getContext("2d");
  ctx.lineCap=ctx.lineJoin="round";
  // Mientras se arrastra el dedo solo cambia el último trazo.
  let fondo;
  let previos;
  return (trazos,actual="",reusar=false)=>{
    // Quien adivina recibe instantáneas completas. Añadir solo los trazos nuevos.
    if (!actual && previos && previos.every((t,i) => t === trazos[i])) {
      trazar(trazos.slice(previos.length));
      previos = trazos;
      return;
    }
    previos = actual ? null : trazos;
    ctx.clearRect(0,0,504,378);
    if(actual && reusar && fondo) {
      ctx.globalCompositeOperation="source-over";
      ctx.drawImage(fondo,0,0);
    } else {
      trazar(trazos);
      if(actual) {
        fondo ??= canvas.cloneNode(false);
        const copia=fondo.getContext("2d");
        copia.clearRect(0,0,504,378);
        copia.drawImage(canvas,0,0);
      }
    }
    if(actual) trazar([actual]);
  };
  function trazar(trazos){
    if (!trazos.length) return;
    const css=getComputedStyle(canvas);
    for (const t of trazos) {
      const tinta=tintas[t[0]];
      ctx.globalCompositeOperation=tinta ? "source-over" : "destination-out";
      ctx.strokeStyle=css.getPropertyValue(tinta || "--texto").trim();
      ctx.lineWidth=tinta ? 7 : 28;
      ctx.beginPath();
      for(let i=1;i<t.length;i+=2) {
        const x=escala.indexOf(t[i])*8, y=escala.indexOf(t[i+1])*6;
        if(i===1) ctx.moveTo(x+.1,y);
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
  };
}
export function lienzo(padre,v,enviar) {
  if (v.galeria?.length) {
    // Un único lienzo para todo el grupo, incluso en partidas de quince.
    const galeria = el("section",{class:"album","aria-label":"Galería de dibujos"});
    const titulo = el("strong",{"aria-live":"polite"});
    const anterior = el("button",{type:"button","aria-label":"Dibujo anterior"},"‹");
    const siguiente = el("button",{type:"button","aria-label":"Dibujo siguiente"},"›");
    const posicion = el("span");
    padre.append(galeria);
    galeria.append(titulo);
    const mostrar = hoja(galeria);
    galeria.append(el("div",{},anterior,posicion,siguiente));
    let indice = 0;
    function cambiar(paso) {
      const total = v.galeria.length;
      indice = (indice + paso + total) % total;
      const {nombre, palabra, trazos} = v.galeria[indice];
      titulo.textContent = nombre + " · " + palabra;
      posicion.textContent = (indice+1) + " / " + total;
      mostrar(trazos);
    }
    anterior.onclick = () => cambiar(-1);
    siguiente.onclick = () => cambiar(1);
    cambiar(0);
    return;
  }
  const pintar=hoja(padre);
  const c=padre.lastChild;
  pintar(v.trazos);
  if(!v.actor || !v.clock) return {actualizar:w=>pintar(w.trazos)};
  let color=0, puntos=[], id, ocupado=false;
  const cola=[];
  const aviso=el("small",{role:"status"});
  const paleta=el("div",{class:"paleta"});
  padre.append(paleta,aviso);
  ["Tinta","Rojo","Azul","Amarillo","Borrar"].forEach((label,i)=>{
    const b=el("button",{type:"button","aria-label":label,"aria-pressed":String(!i)},i===4?"⌫":"●");
    if(i<4) b.style.color="var("+tintas[i]+")";
    b.onclick=()=>{
      paleta.children[color].setAttribute("aria-pressed","false");
      color=i;
      b.setAttribute("aria-pressed","true");
    };
    paleta.append(b);
  });
  function dibujar(){
    const total=v.trazos.slice();
    for(const [a,t] of cola) if(a===3) total.push(t); else if(a===2) total.pop();
    pintar(total,puntos.length ? color+puntos.join("") : "");
  }
  function procesar(){
    if(ocupado || !cola.length || !c.isConnected) return;
    ocupado=true;
    const [a,t]=cola[0];
    Promise.resolve(enviar(v.rev,a,t)).catch(()=>{
      aviso.textContent="No llegó el trazo. Intenta otra vez.";
      cola.length=0; ocupado=false; dibujar();
    });
  }
  function accion(a,t="") {
    if(cola.some(([n])=>n<2)) return;
    const pendientes = cola.reduce((n,[a]) => a===3 ? n+1 : Math.max(0,n-1),v.trazos.length);
    if (a===2 && !pendientes) return;
    aviso.textContent="";
    if(a===3 && pendientes>=80) {
      aviso.textContent="Lienzo lleno. Deshaz un trazo."; dibujar(); return;
    }
    cola.push([a,t]); dibujar(); procesar();
  }
  function punto(e) {
    if(e.pointerId!==id) return;
    const r=c.getBoundingClientRect();
    const letra=n=>escala[Math.max(0,Math.min(63,Math.round(n*63)))];
    const p=letra((e.clientX-r.left)/r.width)+letra((e.clientY-r.top)/r.height);
    if(p===puntos.at(-1)) return;
    puntos.push(p);
    if(puntos.length===1) dibujar();
    else pintar([],color+puntos.join(""),true);
  }
  c.style.touchAction="none";
  c.onpointerdown=e=>{
    if(id!==undefined) return;
    id=e.pointerId; c.setPointerCapture(id); punto(e);
  };
  c.onpointermove=punto;
  c.onpointercancel=()=>{ id=undefined; puntos=[]; dibujar(); };
  c.onpointerup=e=>{
    if(e.pointerId!==id) return;
    punto(e);
    const n=Math.min(39,puntos.length);
    const t=Array.from({length:n},(_,i)=>puntos[Math.round(i*(puntos.length-1)/Math.max(1,n-1))]);
    puntos=[]; id=undefined;
    accion(3,color+t.join(""));
  };
  return {accion,actualizar(w){
    if(w.rev!==v.rev && ocupado){ cola.shift(); ocupado=false; }
    v=w; dibujar(); procesar();
  }};
}

// El formulario permanece montado al recibir un trazo, un acierto o un reloj más corto.
export function chatDibujo(padre, inicial, enviar) {
  const chat = el("section", {class:"chat-dibujo", "aria-label":"Respuestas del grupo"});
  const estado = el("strong"), premio = el("b");
  const lista = el("ol", {role:"log", "aria-label":"Últimos intentos", "aria-live":"polite"});
  const aviso = el("small", {role:"status"});
  const entrada = el("input", {maxlength:40, autocomplete:"off", autocapitalize:"off", spellcheck:"false",
    enterkeyhint:"send", placeholder:"Escribe tu respuesta", "aria-label":"Tu respuesta"});
  const boton = el("button",{type:"submit", "aria-label":"Enviar respuesta"},"Enviar");
  const form = el("form",{},entrada,boton);
  chat.append(el("header",{},estado,premio), lista);
  if (!inicial.actor) chat.append(form, aviso);
  padre.append(chat);
  let anterior, mensajes, ocupado = false;
  form.onsubmit = async e => {
    e.preventDefault();
    const texto = entrada.value.trim();
    if (!texto || ocupado || form.hidden) return;
    ocupado = boton.disabled = true;
    entrada.value = "";
    entrada.focus({preventScroll:true});
    aviso.textContent = "";
    try {
      await enviar(inicial.chat.inicio, "adivinar", texto);
    } catch {
      if (!entrada.value) entrada.value = texto;
      aviso.textContent = "No llegó tu respuesta. Vuelve a intentarlo.";
    } finally {
      ocupado = boton.disabled = false;
    }
  };
  function actualizar({chat: actual}) {
    if (anterior && actual.aciertos.length > anterior.aciertos.length) {
      window.fiestaSound?.play("acierto");
      const ultimo=actual.aciertos.at(-1);
      const sello=el("span",{class:"puntos-trazo","aria-hidden":"true"},"+"+ultimo.puntos);
      chat.querySelector(".puntos-trazo")?.remove();
      chat.append(sello);
      sello.onanimationend=sello.onanimationcancel=()=>sello.remove();
    }
    anterior = actual;
    const cantidad = actual.aciertos.length;
    estado.textContent = actual.mio ? "¡Acertaste! +" + actual.mio : "Aciertos · " + cantidad + " de " + actual.total;
    premio.textContent = actual.mio ? cantidad + " de " + actual.total : "Siguiente +" + actual.siguiente;
    form.hidden = !!actual.mio;
    if (actual.mio) aviso.textContent = "Ya sumaste. Guarda el secreto.";
    const clave = JSON.stringify(actual.mensajes);
    if (mensajes === clave) return;
    mensajes = clave;
    lista.replaceChildren(...actual.mensajes.map(m => el("li", {class:m.puntos ? "acertado" : ""},
      el("strong",{},m.nombre), m.puntos ? "¡Acertó! +" + m.puntos : m.texto)));
    lista.scrollTop = lista.scrollHeight;
  }
  actualizar(inicial);
  return actualizar;
}
