import { el } from "./dom.js?v=17.1.2";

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

export function confirmarGrupo(actual) {
  return actual.intensidad !== 3 || window.confirm(
    "Contenido +18 con temas sexuales. ¿Todos tienen 18 años o más y aceptan jugar? Si alguien duda, cancela y elige otro nivel."
  );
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
  const cabecera=el("summary",{},el("span",{},el("strong",{},"Ajustes generales"),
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
    const b = el("button", { type: "button", class: "btn sec", disabled: !editable,
      "aria-pressed": String(activo) }, (activo ? "✓ " : "") + (reto ? "Retos +18" : "Preguntas +18"));
    b.onclick = () => cambiar({ ...actual, intensidad: activo ? 1 : 3 });
    caja.append(b);
    if (activo) caja.append(el("small", {role: "status"},
      reto ? "Solo adultos. Retos con temas sexuales y verdades de Picante. Todos deben estar de acuerdo. Puedes pasar siempre." : "Solo adultos. Incluye temas sexuales. Todos deben estar de acuerdo."));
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
