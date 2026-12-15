import { el, conSvg } from "./dom.js?v=12.3.3";
import {
  estado,
  guardarPerfil,
  guardarListaLocal,
  cargarListaLocal,
} from "./state.js?v=12.3.3";
import { ir, regresar } from "./navigation.js?v=12.3.3";
import { MAX_NOMBRE, limpiarNombre } from "./players.js?v=12.3.3";
import { svg, normalizar, igual } from "./characters.js?v=12.3.3";
import { limits, cast, palettes, encode, decode } from "./portrait.js?v=12.3.3";
export function frame(app, ctx) {
  app.classList.add("paper");
  ctx.alSalir(() => app.classList.remove("paper"));
  const host = el("div", { class: "studio-host" }),
    root = host.attachShadow({ mode: "open" }),
    panel = el("section");
  root.append(
    el("link", { rel: "stylesheet", href: "css/studio.css?v=12.3.3" }),
    panel,
  );
  app.append(host);
  return panel;
}
export function button(label, fn, cls = "") {
  const b = el("button", { type: "button", class: cls }, label);
  b.onclick = fn;
  return b;
}
export const face = (sel, size) =>
  conSvg("span", { class: "face", style: "--size:" + size + "px" }, svg(sel));
const designs = ["Liso", "Rayas", "Estrella", "Rayo", "Deportivo", "Capucha"];
export function studio(app, datos, ctx) {
  const panel = frame(app, ctx),
    old = estado.perfil,
    legacy = normalizar(old?.personaje);
  let d = decode(legacy) || cast[0],
    key = "style",
    classic = !!legacy && !decode(legacy),
    history = [];
  const name = el("input", {
    maxlength: MAX_NOMBRE,
    placeholder: "Tu nombre",
    "aria-label": "Tu nombre",
  });
  name.value = old?.nombre || "";
  const error = el("small", { role: "alert" });
  const area = el("div", { class: "edit" });
  const save = () => {
    const nombre = limpiarNombre(name.value);
    if (!nombre) {
      error.textContent = "Escribe tu nombre para jugar.";
      name.focus();
      return;
    }
    const personaje = classic ? legacy : encode(d);
    const list = estado.local?.jugadores ?? cargarListaLocal();
    const own =
      legacy &&
      old &&
      Array.isArray(list) &&
      list.find(
        (j) =>
          j?.nombre === old.nombre &&
          normalizar(j.personaje) &&
          igual(j.personaje, old.personaje),
      );
    if (own) {
      own.personaje = personaje;
      guardarListaLocal(list);
    }
    guardarPerfil({ nombre, personaje });
    const codigo = estado.salaPendiente;
    estado.salaPendiente = null;
    if (datos.volver && !codigo) regresar("menu");
    else ir(codigo ? "unirse" : "menu", codigo ? { codigo } : {}, { reemplazar: true });
  };
  const title = el(
    "header",
    {},
    el("h2", {}, old ? "Mi personaje" : "Crea tu personaje"),
    button("Clásicos", () => ir("perfil", { ...datos, clasico: true }), "tag"),
  );
  if (datos.volver) title.prepend(button("‹", () => regresar("menu"), "back"));
  panel.append(
    title,
    name,
    error,
    area,
    el(
      "div",
      { class: "row end" },
      button(
        "ALEATORIO",
        () =>
          change(
            Object.fromEntries(
              Object.entries(limits).map(([k, n]) => [
                k,
                k === "pet" ? d.pet : Math.floor(Math.random() * n),
              ]),
            ),
          ),
        "t",
      ),
      button("GUARDAR", save, "y"),
    ),
  );
  function change(p) {
    history.push({ d, classic });
    if (history.length > 60) history.shift();
    classic = false;
    d = { ...d, ...p };
    render();
  }
  function swatch(k, label) {
    return el(
      "div",
      { class: "palette" },
      el("small", {}, label),
      ...palettes[k].map((c, i) => {
        const b = button("", () => change({ [k]: i }), "dot");
        b.style.background = c;
        b.ariaLabel = label + " " + (i + 1);
        b.setAttribute("aria-pressed", d[k] === i);
        return b;
      }),
    );
  }
  function render() {
    const labels = {
      style: d.pet ? "Animalito" : "Peinado",
      eye: "Ojos",
      mouth: "Boca",
      lens: "Lentes",
      hat: "Extras",
      print: "Polo",
      bg: "Fondo",
    };
    const undo = button(
      "↶",
      () => {
        ({ d, classic } = history.pop());
        render();
      },
      "back",
    );
    undo.disabled = !history.length;
    undo.ariaLabel = "Deshacer";
    const current = classic ? legacy : encode(d);
    const see = button(
      "Ver al grupo",
      () =>
        area.replaceChildren(
          el(
            "div",
            { class: "opts" },
            ...[d, ...cast.slice(1)].map((o, i) =>
              face(i ? encode(o) : current, 105),
            ),
          ),
          button("Volver", render),
        ),
      "tag",
    );
    area.replaceChildren(
      el(
        "div",
        { class: "row kinds" },
        ...["Persona", "Animal"].map((t, i) =>
          button(
            t,
            () => change({ pet: i }),
            !classic && d.pet === i ? "y" : "",
          ),
        ),
      ),
      el("div", { class: "stage" }, face(current, 176), undo),
    );
    if (classic) {
      area.append(
        el(
          "small",
          {},
          "Conservas tu personaje clásico. Elige Persona o Animal para crear un retrato.",
        ),
      );
      return;
    }
    area.append(
      el(
        "div",
        { class: "tabs" },
        ...Object.entries(labels).map(([k, label]) =>
          button(
            label,
            () => {
              key = k;
              render();
            },
            "tag " + (key === k ? "y" : ""),
          ),
        ),
      ),
    );
    if (key === "bg") area.append(swatch("bg", "Fondo"));
    else {
      const grid = el("div", { class: "opts" });
      if (key === "lens") grid.style.gridTemplateColumns = "repeat(4,1fr)";
      for (let i = 0; i < limits[key]; i++) {
        const o = {
          ...d,
          ...(key === "style"
            ? { hat: 0, lens: 0 }
            : key === "eye"
              ? { lens: 0 }
              : {}),
          [key]: i,
        };
        const b = button(
          face(encode(o), 62),
          () => change({ [key]: i }),
          d[key] === i ? "y pick" : "",
        );
        b.ariaLabel =
          key === "print" ? designs[i] : labels[key] + " " + (i + 1);
        b.setAttribute("aria-pressed", d[key] === i);
        if (key === "print") b.append(el("small", {}, designs[i]));
        grid.append(b);
      }
      area.append(grid);
    }
    if (key === "style")
      d.pet
        ? area.append(swatch("fur", "Pelaje"))
        : area.append(swatch("skin", "Piel"), swatch("dye", "Pelo"));
    if (key === "print") area.append(swatch("shirt", "Color"));
    area.append(see);
  }
  render();
}
