// Arranque de Fiesta Party. El perfil no necesita Firebase: la conexión se prueba solo cuando se pide (Etapa 4 la usará para las salas).
import { el } from "./dom.js";
import { cargarCatalogo } from "./characters.js";
import { cargarPerfil } from "./state.js";
import { registrar, ir } from "./navigation.js";
import { pintarPerfil } from "./profile.js";
import { pintarMenu, pintarModalidad, pintarPronto, pintarAjustes } from "./menu.js";
import { pintarCatalogo } from "./catalog.js";
import { iniciarDecoracion } from "./decoration.js";

registrar("perfil", pintarPerfil);
registrar("menu", pintarMenu);
registrar("modalidad", pintarModalidad);
registrar("catalogo", pintarCatalogo);
registrar("pronto", pintarPronto);
registrar("ajustes", pintarAjustes);
iniciarDecoracion();

async function iniciar() {
  const app = document.getElementById("app");
  try {
    await cargarCatalogo();
    cargarPerfil();
    await ir("perfil");
  } catch (err) {
    console.error("[Fiesta Party] No se pudo arrancar:", err);
    const reintentar = el("button", { class: "btn play", type: "button" }, "Reintentar");
    reintentar.addEventListener("click", () => location.reload());
    app.replaceChildren(el("section", { class: "tarjeta error", role: "alert" },
      el("h1", {}, "No se pudo abrir Fiesta Party"), el("p", {}, err.message), reintentar));
  }
}
iniciar();
