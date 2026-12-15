// Arranque de Fiesta Party. El perfil no necesita Firebase: la conexión se prueba solo cuando se pide (Etapa 4 la usará para las salas).
import { el } from "./dom.js?v=14.1.0";
import { normalizar } from "./characters.js?v=14.1.0";
import { cargarPerfil, guardarPerfil, estado } from "./state.js?v=14.1.0";
import { registrar, ir, regresar } from "./navigation.js?v=14.1.0";
import { studio as pintarPerfil } from "./studio.js?v=14.1.0";
import { pintarMenu, pintarModalidad, pintarPronto, pintarAjustes } from "./menu.js?v=14.1.0";
import { pintarCatalogo } from "./catalog.js?v=14.1.0";
import { pintarGuiaModos } from "./guia-modos.js?v=14.1.0";
import { pintarLocalJugadores, pintarLocalPartida } from "./local-ui.js?v=14.1.0";
import { pintarPartidaAjustes, pintarPartidaLocal, pintarPartidaOnline } from "./partida-ui.js?v=14.1.0";
import { explicarError } from "./connection-status.js?v=14.1.0";

registrar("perfil", pintarPerfil);
registrar("menu", pintarMenu);
registrar("modalidad", pintarModalidad);
registrar("catalogo", (app, datos, contexto) => datos.consulta ? pintarGuiaModos(app, datos, contexto) : pintarCatalogo(app, datos, contexto));
registrar("pronto", pintarPronto);
registrar("ajustes", pintarAjustes);
registrar("local-jugadores", pintarLocalJugadores);
registrar("local-partida", pintarLocalPartida);
registrar("partida-ajustes", pintarPartidaAjustes);
registrar("partida-local", pintarPartidaLocal);
registrar("partida", pintarPartidaOnline);

// Las salas usan Firebase: su código se descarga solo al entrar a ellas, así el resto de la app nunca depende de Firebase.
function perezosa(ruta, funcion) {
  return async (app, datos, contexto) => {
    let modulo;
    try { modulo = await import(ruta); }
    catch (err) {
      if (!contexto.vigente()) return;
      console.error("[Fiesta Party] No se pudo cargar", ruta, err);
      const { titulo, ayuda } = explicarError({ code: "no-carga-firebase", detail: err && err.message });
      const volver = el("button", { class: "btn play", type: "button" }, app.dataset.screen === "sala-nueva" ? "Volver" : "Volver al menú");
      volver.addEventListener("click", () => regresar("menu"));
      app.append(el("section", { class: "tarjeta error", role: "alert" }, el("h1", {}, titulo), el("p", {}, ayuda), volver));
      return;
    }
    if (contexto.vigente()) return modulo[funcion](app, datos, contexto);
  };
}
registrar("fiesta-cards", perezosa("./cards-ui.js?v=14.1.0", "pintarCards"));
registrar("lobby", perezosa("./lobby.js?v=14.1.0", "pintarLobby"));
registrar("unirse", perezosa("./lobby.js?v=14.1.0", "pintarUnirse"));
registrar("sala-nueva", perezosa("./lobby.js?v=14.1.0", "pintarSalaNueva"));

// Enlace de invitación: ?sala=ABCD
const enlaceSala = new URLSearchParams(location.search).get("sala");
if (enlaceSala && /^[A-Za-z]{4}$/.test(enlaceSala)) estado.salaPendiente = enlaceSala.toUpperCase();


async function iniciar() {
  const app = document.getElementById("app");
  try {
    cargarPerfil();
    if (estado.perfil) {
      const personaje = normalizar(estado.perfil.personaje);
      if (!personaje) estado.perfil = null;
      else if (estado.perfil.personaje.cuerpo !== personaje.cuerpo) guardarPerfil({...estado.perfil, personaje});
    }
    await ir(estado.perfil && !estado.salaPendiente ? "menu" : "perfil");
  } catch (err) {
    console.error("[Fiesta Party] No se pudo arrancar:", err);
    const reintentar = el("button", { class: "btn play", type: "button" }, "Reintentar");
    reintentar.addEventListener("click", () => location.reload());
    app.replaceChildren(el("section", { class: "tarjeta error", role: "alert" },
      el("h1", {}, "No se pudo abrir Fiesta Party"), el("p", {}, err.message), reintentar));
  }
}
iniciar();
