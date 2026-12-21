// El perfil y el menú se abren sin descargar los juegos ni Firebase.
import { el } from "./dom.js?v=19.6.0";
import { normalizar } from "./characters.js?v=19.6.0";
import { cargarPerfil, guardarPerfil, estado } from "./state.js?v=19.6.0";
import { registrar, ir, regresar } from "./navigation.js?v=19.6.0";
import { studio as pintarPerfil } from "./studio.js?v=19.6.0";
import { pintarMenu, pintarModalidad, pintarPronto, pintarAjustes } from "./menu.js?v=19.6.0";

registrar("perfil", pintarPerfil);
registrar("menu", pintarMenu);
registrar("modalidad", pintarModalidad);
const pintarGuiaModos = perezosa("./guia-modos.js?v=19.6.0", "pintarGuiaModos", { css: ["css/guia.css?v=19.6.0","css/catalogo.css?v=19.6.0"] });
const pintarCatalogo = perezosa("./catalogo-ui.js?v=19.6.0", "pintarCatalogo", { css:"css/catalogo.css?v=19.6.0" });
registrar("catalogo", (app, datos, contexto) => datos.consulta ? pintarGuiaModos(app, datos, contexto) : pintarCatalogo(app, datos, contexto));
registrar("pronto", pintarPronto);
registrar("ajustes", pintarAjustes);
registrar("local-jugadores", perezosa("./local-ui.js?v=19.6.0", "pintarLocalJugadores"));
registrar("local-partida", perezosa("./local-ui.js?v=19.6.0", "pintarLocalPartida"));
const partidaCSS = "css/partida.css?v=19.6.0";
const pintarNoche = perezosa("./noche.js?v=19.6.0", "pintarNocheLocal", {css:partidaCSS});
registrar("noche-local", (app, datos, contexto) => pintarNoche(app, {
  volver: () => regresar("catalogo", { modalidad:"local", origen:"menu" })
}, contexto));
const estilosPartida = ["css/vivos.css?v=19.6.0", partidaCSS];
registrar("partida-ajustes", perezosa("./partida.js?v=19.6.0", "pintarPartidaAjustes", {css:estilosPartida}));
registrar("partida-local", perezosa("./partida.js?v=19.6.0", "pintarPartidaLocal", {css:estilosPartida}));
registrar("partida", perezosa("./partida.js?v=19.6.0", "pintarPartidaOnline", {css:estilosPartida}));

// Las reglas específicas de partida completan el tema. Los demás estilos lo preceden.
const estilos = new Map();
function cargarEstilo(href) {
  if (!estilos.has(href)) {
    const enlace = el("link", { rel: "stylesheet", href });
    const carga = new Promise((resolve, reject) => {
      enlace.onload = () => resolve();
      enlace.onerror = () => {
        enlace.remove();
        estilos.delete(href);
        reject(Object.assign(new Error("No se pudo cargar " + href), { code: "estilo" }));
      };
    });
    estilos.set(href, carga);
    const tema = document.getElementById("estilo-general");
    if (href === partidaCSS) tema.after(enlace);
    else tema.before(enlace);
  }
  return estilos.get(href);
}

function perezosa(ruta, funcion, { css, firebase = false } = {}) {
  return async (app, datos, contexto) => {
    let modulo;
    const espera = setTimeout(() => {
      if (contexto.vigente()) app.append(el("p", { role: "status" }, "Cargando…"));
    }, 250);
    try {
      [modulo] = await Promise.all([import(ruta), css && Promise.all([].concat(css).map(cargarEstilo))]);
    }
    catch (err) {
      if (!contexto.vigente()) return;
      console.error("[Fiesta Party] No se pudo cargar", ruta, err);
      const { titulo, ayuda } = firebase && err.code !== "estilo"
        ? { titulo:"No se pudo cargar la sala", ayuda:"Revisa tu conexión o prueba Firebase desde Ajustes." }
        : { titulo: "No se pudo abrir la pantalla", ayuda: "Revisa tu conexión y vuelve a entrar." };
      const volver = el("button", { class: "btn play", type: "button" }, app.dataset.screen === "sala-nueva" ? "Volver" : "Volver al menú");
      volver.addEventListener("click", () => regresar("menu"));
      app.replaceChildren(el("section", { class: "tarjeta error", role: "alert" }, el("h1", {}, titulo), el("p", {}, ayuda), volver));
      return;
    }
    finally { clearTimeout(espera); }
    if (!contexto.vigente()) return;
    app.replaceChildren();
    return modulo[funcion](app, datos, contexto);
  };
}
registrar("fiesta-cards", perezosa("./cards-ui.js?v=19.6.0", "pintarCards", { firebase: true, css:["css/cards.css?v=19.6.0",...estilosPartida] }));
registrar("lobby", perezosa("./lobby.js?v=19.6.0", "pintarLobby", { firebase: true, css:["css/catalogo.css?v=19.6.0","css/vivos.css?v=19.6.0"] }));
registrar("unirse", perezosa("./lobby.js?v=19.6.0", "pintarUnirse", { firebase: true }));
registrar("sala-nueva", perezosa("./lobby.js?v=19.6.0", "pintarSalaNueva", { firebase: true }));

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
