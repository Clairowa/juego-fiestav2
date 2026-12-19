import { el, conSvg } from "./dom.js?v=18.3.0";
import { svg } from "./characters.js?v=18.3.0";

export function retrato(personaje, nombre) {
  return conSvg(
    "span",
    { class: "rostro-mini", "aria-hidden": "true" },
    svg(personaje, nombre),
  );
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
    ultimo?.addEventListener("animationend", () => lluvia.remove(), { once: true });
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
  const cara = (i) => retrato(personajes?.[local ? i : nombres[i]], nombres[i]);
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
          cuadro.append(el("div", {}, cara(k), el("span", {}, nombres[k])));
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
    for (const i of indices)
      tablero.append(
        el(
          "div",
          { class: "ficha-rol" },
          cara(i),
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
    fila.append(cara(i), el("strong", {}, nombres[i]));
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
          el("small", {}, valor === 1 ? "pt" : "pts"),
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
