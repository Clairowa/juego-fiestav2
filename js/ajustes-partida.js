import { el } from "./dom.js?v=15.0.0";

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

export function selectorAjustes(config, actual, editable, cambiar, juego) {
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
  if (juego) {
    const reto = juego === "verdad-o-reto";
    const activo = actual.intensidad === 3;
    const b = el("button", { type: "button", class: "btn sec", disabled: !editable,
      "aria-pressed": String(activo) }, (activo ? "✓ " : "") + (reto ? "Retos +18" : "Preguntas +18"));
    b.onclick = () => cambiar({ ...actual, intensidad: activo ? 1 : 3 });
    caja.append(b);
    if (activo) caja.append(el("small", {role: "status"},
      reto ? "Solo adultos. Retos con temas sexuales y verdades de Picante. Todos deben estar de acuerdo. Puedes pasar siempre." : "Solo adultos. Incluye temas sexuales. Todos deben estar de acuerdo."));
  }
  return caja;
}
