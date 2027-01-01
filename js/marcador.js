import { el, conSvg } from "./dom.js?v=20.4.0";
import { expresion, modes, gestoPuntos } from "./figuras.js?v=20.4.0";
import { svg } from "./characters.js?v=20.4.0";

// La cara cambia solo en la copia de presentación. Los accesorios se conservan.
export function retrato(personaje, nombre, gesto="", clase="rostro-mini") {
  const tipo = typeof gesto==="number" ? modes[gesto]?.[0] : gesto;
  const k = tipo==="enfado" ? 3 : modes.findIndex(m=>m[0]===tipo);
  let cara = svg(k<0 ? personaje : expresion(personaje,k),nombre);
  const detalle = {
    enfado:'<path d="M83 19q0 10-9 10m16-10q0 10 9 10M83 36q0-2-9-2m16 2q0-2 9-2" stroke="var(--red)" stroke-width="5" fill="none"/>',
    fear:'<path d="M93 34q-15 21 0 21t0-21" fill="var(--celeste-local)" stroke-width="3"/>',
    sad:'<path d="M38 69q-11 17 0 17t0-17" fill="var(--celeste-local)" stroke-width="2"/>'
  }[tipo];
  if (detalle) cara=cara.replace("</svg>",detalle+"</svg>");
  return conSvg("span",{class:clase,"aria-hidden":"true","data-animo":tipo || null},cara);
}
export function celebrar(cantidad = 32, pausa = 60) {
  const lluvia = el("div", { class: "papelitos", "aria-hidden": "true" });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let i = 0; i < cantidad; i++)
      lluvia.append(
        el("i", {
          style:
            "left:" +
            ((i * 37) % 100) +
            "%;animation-delay:" +
            (i % 8) * pausa +
            "ms;--x:" +
            (((i * 17) % 81) - 40) +
            "px",
        }),
      );
    // El octavo papel comparte el mayor retraso de la secuencia.
    const ultimo = lluvia.children[7] || lluvia.lastElementChild;
    const retirar = () => lluvia.remove();
    ultimo?.addEventListener("animationend", retirar, { once: true });
    ultimo?.addEventListener("animationcancel", retirar, { once: true });
  }
  return lluvia;
}
export function marcador(v, personajes, local) {
  const {
    tipo,
    nombres,
    valores,
    equipos,
    indices,
    palabra,
    activo,
    aciertos = [],
  } = v.panel;
  const cara = (i,gesto) => retrato(personajes?.[local ? i : nombres[i]], nombres[i],gesto);
  const tablero = el("div", {
    class: "marcador " + tipo + (v.clock ? " compacto" : ""),
  });
  if (equipos) {
    equipos.forEach((grupo, i) => {
      const cuadro = el(
        "section",
        { class: "bando" + (!v.fin && activo === i ? " juega" : "") },
        el(
          "div",
          {},
          el("strong", {}, i ? "☾ Luna" : "☀ Sol"),
          el("b", {}, String(valores[i])),
        ),
      );
      if (v.fin) {
        const empate = valores[0] === valores[1];
        const primero = valores[i] > valores[1 - i];
        cuadro.classList.toggle("primer-equipo", primero);
        cuadro.append(el("strong", { class: "puesto-equipo" },
          empate ? "Empate" : primero ? "1.er lugar" : "2.º lugar"));
      }
      if (!v.clock)
        for (const k of grupo)
          cuadro.append(el("div", {}, cara(k,v.fin && valores[0]!==valores[1] ? (valores[i]>valores[1-i]?"win":"sad") : ""), el("span", {}, nombres[k])));
      cuadro.dataset.indice=i;
      tablero.append(cuadro);
    });
    return tablero;
  }
  if (indices) {
    if (palabra)
      tablero.append(
        el(
          "div",
          { class: "clave-final" },
          el("small", {}, "PALABRA SECRETA"),
          el("strong", {}, palabra),
        ),
      );
    tablero.append(
      el(
        "strong",
        {},
        palabra
          ? indices.length === 1
            ? "Impostor"
            : "Impostores"
          : "Sospechosos",
      ),
    );
    for (const [pos, i] of indices.entries())
      tablero.append(
        el(
          "div",
          { class: "ficha-rol", style: "--demora:" + Math.min(pos * 65, 240) + "ms" },
          cara(i,palabra?"shock":"sus"),
          el("strong", {}, nombres[i]),
        ),
      );
    return tablero;
  }
  const vidas = tipo === "vidas",
    max = Math.max(...valores);
  const orden = nombres.map((_, i) => i);
  if (!vidas || v.fin) orden.sort((a, b) => valores[b] - valores[a]);
  for (const [pos, i] of orden.entries()) {
    const valor = valores[i],
      acerto = aciertos.includes(nombres[i]);
    const lider = vidas ? i === v.turn : valor === max && max > 0;
    const fila = el("div", {
      class:
        "fila-mesa" +
        (lider ? " lider" : "") +
        (vidas && !valor ? " fuera" : ""),
      style: "--demora:" + Math.min(pos * 55, 420) + "ms",
    });
    if (!vidas)
      fila.append(
        el(
          "b",
          { class: "posicion" },
          String(1 + orden.findIndex((k) => valores[k] === valor)),
        ),
      );
    fila.append(cara(i,gestoPuntos(v.panel,i,v.fin)), el("strong", {}, nombres[i]));
    if (acerto) fila.classList.add("sumo");
    if (acerto) fila.append(el("b", { class: "acierto" }, "+1"));
    if (vidas)
      fila.append(
        el(
          "b",
          { class: "corazones", "aria-label": valor + " vidas" },
          valor ? "♥".repeat(valor) + "♡".repeat(2 - valor) : "Fuera",
        ),
      );
    else
      fila.append(
        el(
          "span",
          { class: "puntaje" },
          String(valor),
          el("small", {}, v.panel.unidad || (valor === 1 ? "pt" : "pts")),
        ),
      );
    fila.dataset.indice=i;
    tablero.append(fila);
  }
  return tablero;
}

// En turnos sucesivos conservamos los SVG y actualizamos solo la posición y el valor.
export function actualizarTablero(tablero,v) {
  const {valores,tipo,equipos}=v.panel;
  tablero.classList.add("continua");
  const filas=Array.from(tablero.children);
  if(tipo==="vidas"){
    filas.forEach((fila,i)=>fila.classList.toggle("lider",v.turn===i));
    return tablero;
  }
  const max=Math.max(...valores);
  const orden=valores.map((_,i)=>i).sort((a,b)=>valores[b]-valores[a]);
  for(const fila of filas){
    const i=Number(fila.dataset.indice);
    const p=fila.querySelector(equipos?"b":".puntaje");
    const cambia=Number(p.firstChild.nodeValue)!==valores[i];
    p.classList.toggle("cambia",cambia);
    if(cambia) p.firstChild.nodeValue=String(valores[i]);
    if(equipos)continue;
    if(cambia)p.lastChild.textContent=valores[i]===1?"pt":"pts";
    fila.classList.toggle("lider",max>0 && valores[i]===max);
    fila.querySelector(".posicion").textContent=String(1+orden.findIndex(k=>valores[k]===valores[i]));
  }
  if(!equipos) {
    const porId=new Map(filas.map(f=>[Number(f.dataset.indice),f]));
    for(const i of orden) tablero.append(porId.get(i));
  }
  return tablero;
}
