import { el, conSvg } from "./dom.js?v=18.1.0";

let carga;
export function cargarAjustes() {
  if (!carga) carga = Promise.all(["categories", "settings"].map(async nombre => {
    const r = await fetch("data/" + nombre + ".json", { cache: "no-cache" });
    if (!r.ok) throw new Error("No se pudo cargar " + nombre);
    return r.json();
  })).then(([c, s]) => ({ categorias: c.categorias, intensidades: s.intensidades }))
    .catch(err => { carga = null; throw err; });
  return carga;
}

export function opciones(meta = {}) {
  return { categoria: meta.category ?? "amigos", intensidad: meta.intensity ?? 1 };
}

// Dibujos fijos. Los nombres editables del catálogo se insertan como texto.
const dibujos = {
  amigos:'<circle cx="12" cy="19" r="10" fill="var(--sun)"/><circle cx="27" cy="19" r="10" fill="var(--mint)"/><path d="M8 16v2m6-2v2m9-2v2m6-2v2M8 22q3 4 6 0m9 0q3 4 6 0"/>',
  pareja:'<path fill="var(--pink)" d="M20 34 5 19C-4 6 13 0 20 11 27 0 44 6 35 19Z"/><path d="M14 16v2m12-2v2m-9 4q3 4 6 0"/>',
  fiesta:'<path d="M4 35 12 10 30 28Z" fill="var(--sun)"/><path d="M10 18 22 30 15 32 8 25Z" fill="var(--pink)"/><path d="M19 11q7-1 3-7M26 15l7-7m-4 12q5-5 8 1"/><circle cx="32" cy="5" r="3" fill="var(--mint)"/>',
  1:'<circle cx="20" cy="20" r="16" fill="var(--sun)"/><path fill="currentColor" d="M5 14h30q-3 14-12 5l-3-3-3 3Q8 28 5 14Z"/><path d="M14 25q6 6 12 0"/>',
  2:'<path fill="var(--red)" d="M4 32Q19 28 18 15C20 4 37 7 33 19Q28 36 4 32Z"/><path fill="var(--mint)" d="M17 14Q19 6 27 8L31 2l4 2-4 6q5 2 3 8l-5-4-3 4-2-6Z"/><path d="M22 20q-1 4-5 6"/>',
  ajustes:'<path d="M4 10h32M4 20h32M4 30h32"/><g fill="var(--sun)"><circle cx="13" cy="10" r="4"/><circle cx="27" cy="20" r="4"/><circle cx="17" cy="30" r="4"/></g>'
};
function dibujo(clave) {
  return conSvg("span",{class:"dibujo-ajuste","aria-hidden":"true"},
    '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+dibujos[clave]+'</svg>');
}

function sello() {
  return el("b",{class:"sello-edad","aria-hidden":"true"},"+18");
}

export function avisoAdultos(juego) {
  const texto = juego==="verdad-o-reto" ? "Retos con temas sexuales y verdades de Picante. Puedes pasar cualquier reto." :
    juego==="fiesta-cards" ? "Hay temas sexuales. Los shots son opcionales y pueden ser sin alcohol." :
    "Las preguntas incluyen temas sexuales.";
  return el("aside",{class:"aviso-edad",role:"status"},sello(),
    el("div",{},el("strong",{},"Solo para adultos"),el("p",{},texto+" Todos deben aceptar.")));
}

// Una sola confirmación pendiente por pantalla, también al repetir la partida.
const confirmaciones=new WeakMap();
export function confirmarGrupo(actual,contexto) {
  if(actual.intensidad!==3) return true;
  if(!contexto.vigente() || confirmaciones.get(contexto)) return false;
  if(!confirmaciones.has(contexto)) contexto.alSalir?.(()=>confirmaciones.get(contexto)?.close());
  const aceptar=el("button",{type:"button",class:"btn play"},"Sí, todos aceptamos");
  const volver=el("button",{type:"button",class:"btn sec",autofocus:true},"Cancelar");
  const dialogo=el("dialog",{class:"pase-edad","aria-labelledby":"edad-titulo","aria-describedby":"edad-info"},
    el("div",{class:"entrada-edad"},sello(),el("strong",{},"Solo para adultos")),
    el("h2",{id:"edad-titulo"},"¿Todos tienen 18 años o más y quieren jugar?"),
    el("p",{id:"edad-info"},"Hay temas sexuales. Si alguien duda, cancela y elige otro nivel."),
    aceptar,volver);
  confirmaciones.set(contexto,dialogo);
  document.body.append(dialogo);
  return new Promise(resolve=>{
    aceptar.onclick=()=>dialogo.close("si");
    volver.onclick=()=>dialogo.close();
    dialogo.onclose=()=>{
      confirmaciones.set(contexto,null);
      dialogo.remove();
      resolve(dialogo.returnValue==="si" && contexto.vigente());
    };
    dialogo.showModal();
  });
}

export function resumenMazo(n) {
  const texto = n === 0 ? "Sin cartas. Elige otro mazo." :
    n + (n === 1 ? " carta" : " cartas") + (n < 20 ? " · Combina más temas para evitar repeticiones." : " disponibles");
  return el("small", { role: "status" }, texto);
}

const temasTabu = {
  "": "Todos", comida: "Comida y bebida", diario: "Vida diaria", jerga: "Expresiones",
  fiesta: "Fiesta y música", estudio: "Estudio y trabajo", lugares: "Lugares y costumbres"
};

// El estado pertenece a la pantalla, nunca a la sala ni a la configuración de juego.
export function panelAjustes(estado, resumen, ...contenido) {
  const panel=el("details",{class:"panel-ajustes"});
  panel.open=!!estado.abierto;
  const cabecera=el("summary",{},dibujo("ajustes"),el("span",{},el("strong",{},"Ajustes generales"),
    el("small",{},resumen)));
  cabecera.onclick=()=>{estado.abierto=!panel.open;};
  panel.append(cabecera,...contenido);
  return panel;
}

export function selectorAjustes(config, actual, editable, cambiar, juego, estado={}) {
  const caja = el("div", { class: "ajustes-partida" });
  if (["palabra-prohibida", "bomba-de-palabras"].includes(juego)) caja.classList.add("ajustes-mazo");

  const valores = { region: "mezcla", consignas: true };
  const grupos = [
    ["categoria", "Categoría", config.categorias],
    ["intensidad", "Intensidad", config.intensidades],
  ];
  if (editable && juego === "bomba-de-palabras") {
    grupos.push(["consignas", "Consignas al explotar", [
      { id: true, nombre: "Activadas" }, { id: false, nombre: "Desactivadas" }
    ]]);
  }
  if (editable && juego === "palabra-prohibida") {
    grupos.push(["region", "Sabor local", [
      { id: "mezcla", nombre: "Mezclado" }, { id: "pe", nombre: "Solo peruano" },
      { id: "general", nombre: "Solo general" }
    ]]);
  }
  for (const [campo, titulo, lista] of grupos) {
    const grupo = el("div", { class: "ajustes-grupo", role: "group", "aria-label": titulo }, el("strong", {}, titulo));
    const botones = el("div", { class: "ajustes-opciones" });
    for (const item of lista) {
      const elegido = (actual[campo] ?? valores[campo]) === item.id;
      const b = el("button", { type: "button", class: "btn sec", "aria-pressed": String(elegido), disabled: !editable }, item.nombre);
      if(campo==="categoria" || campo==="intensidad") {
        const clave=campo==="categoria"?item.id:Number(item.id);
        if(Object.hasOwn(dibujos,clave)){
          b.classList.add("opcion-ilustrada");
          b.replaceChildren(dibujo(clave),el("span",{},item.nombre.replace(/^[^\p{L}]+/u,"")));
        }
      }
      if (editable && !elegido) b.addEventListener("click", () => cambiar({ ...actual, [campo]: item.id }));
      botones.append(b);
    }
    grupo.append(botones);
    caja.append(grupo);
  }
  if (juego === "palabra-prohibida") {
    if (editable) {
      const temas = actual.temas || [];
      const grupo = el("div", { class: "ajustes-grupo temas-mazo", role: "group", "aria-label": "Mazos" },
        el("strong", {}, "Mazos"), el("small", {}, " Elige uno o varios"));
      const filas = el("div", { class: "ajustes-opciones" });
      for (const [id, nombre] of Object.entries(temasTabu)) {
        const activo = id ? temas.includes(id) : !temas.length;
        const b = el("button", { type: "button", class: "btn sec", "aria-pressed": String(activo) }, nombre);
        b.onclick = () => cambiar({ ...actual, temas: !id ? [] :
          activo ? temas.filter(t => t !== id) : [...temas, id] });
        filas.append(b);
      }
      grupo.append(filas);
      caja.append(grupo);
    }
  } else if (juego && juego !== "bomba-de-palabras") {
    const reto = juego === "verdad-o-reto";
    const activo = actual.intensidad === 3;
    const b = el("button", { type:"button", class:"btn sec nivel-adulto",disabled:!editable,
      "aria-pressed":String(activo)},sello(),reto?"Retos +18":"Preguntas +18",el("span",{"aria-hidden":"true"}));
    b.onclick=()=>cambiar({...actual,intensidad:activo ? 1 : 3});
    caja.append(b);
    if(activo) caja.append(avisoAdultos(juego));
  }
  const resumen=[config.categorias.find(x=>x.id===actual.categoria)?.nombre,
    actual.intensidad===3?"+18":config.intensidades.find(x=>x.id===actual.intensidad)?.nombre];
  for(const [campo,,lista] of grupos.slice(2)) {
    const nombre=lista.find(x=>x.id===(actual[campo]??valores[campo]))?.nombre;
    resumen.push(campo==="consignas"?"Consignas "+nombre.toLowerCase():nombre);
  }
  if(juego==="palabra-prohibida") resumen.push(actual.temas?.length ? actual.temas.map(id=>temasTabu[id]).join(", ") : "Todos los mazos");
  const panel=panelAjustes(estado,resumen.filter(Boolean).join(" · "),caja);
  const aviso=caja.querySelector('[role="status"]');
  return aviso ? el("div",{},panel,aviso) : panel;
}

export function atajosRondas(max,n,elegir) {
  const fila=el("div",{class:"ajustes-opciones atajos","aria-label":"Elegir rondas"});
  for(const valor of new Set([5,10,15,max])) {
    if(valor>max || valor<1) continue;
    const b=el("button",{type:"button",class:"btn sec","aria-pressed":String(valor===n)},(valor===max?"Máx. ":"")+valor);
    b.onclick=()=>elegir(valor);
    fila.append(b);
  }
  return fila;
}
