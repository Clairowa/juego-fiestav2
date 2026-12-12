import { el } from "./dom.js?v=11.6.1";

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

export function selectorAjustes(config, actual, editable, cambiar) {
  const caja = el("div", { class: "ajustes-partida" });
  for (const [campo, titulo, lista] of [
    ["categoria", "Categoría", config.categorias],
    ["intensidad", "Intensidad", config.intensidades]
  ]) {
    const grupo = el("div", { class: "ajustes-grupo", role: "group", "aria-label": titulo }, el("strong", {}, titulo));
    const botones = el("div", { class: "ajustes-opciones" });
    for (const item of lista) {
      const elegido = actual[campo] === item.id;
      const b = el("button", { type: "button", class: "btn sec", "aria-pressed": String(elegido), disabled: !editable }, item.nombre);
      if (editable && !elegido) b.addEventListener("click", () => cambiar({ ...actual, [campo]: item.id }));
      botones.append(b);
    }
    grupo.append(botones);
    caja.append(grupo);
  }
  return caja;
}
