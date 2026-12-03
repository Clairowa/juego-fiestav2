// Menú principal. PROVISIONAL (Etapa 2): saluda al jugador y deja probar la conexión. La Etapa 3 lo reemplaza
// por el menú real y el catálogo de modos.
import { el, conSvg } from "./dom.js";
import { ir } from "./navigation.js";
import { estado } from "./state.js";
import { svg } from "./characters.js";

export function pintarMenu(app) {
  const perfil = estado.perfil;
  if (!perfil) { ir("perfil"); return; }

  const zona = el("div", { class: "zona-conexion" });
  const cambiar = el("button", { class: "btn sec", type: "button" }, "Cambiar personaje o nombre");
  cambiar.addEventListener("click", () => ir("perfil"));
  const probar = el("button", { class: "btn sec", type: "button" }, "Probar conexión con Firebase");
  probar.addEventListener("click", () => import("./connection-status.js").then(m => m.probarConexion(zona)));

  app.append(el("section", { class: "tarjeta" },
    conSvg("div", { class: "avatar-menu" }, svg(perfil.personaje, "Tu personaje")),
    el("h1", {}, `¡Hola, ${perfil.nombre}!`),
    el("p", {}, "El menú con los modos de juego llega en la Etapa 3."),
    estado.guardadoOk ? "" : el("p", { class: "aviso", role: "alert" }, "Tu navegador no deja guardar datos (modo privado o bloqueado): tendrás que elegir tu personaje de nuevo la próxima vez."),
    cambiar, probar, zona));
}
