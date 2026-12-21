// La preparación y la entrada a la sala se comparten con los juegos de mesa.
// Las preguntas cargan su propia interfaz solo al confirmar la partida.
import { atajosRondas, cargarAjustes, opciones, selectorAjustes, confirmarGrupo } from "./ajustes-partida.js?v=19.7.0";
import { el } from "./dom.js?v=19.7.0";
import { ir, alSalir, regresar } from "./navigation.js?v=19.7.0";
import { estado, olvidarSala } from "./state.js?v=19.7.0";
import { cargarModos } from "./catalog.js?v=19.7.0";
import { cargarContenido, mazoPartida, iniciarConMazo, capacidad } from "./content-manager.js?v=19.7.0";
import { grupoLocal } from "./players.js?v=19.7.0";
import { crearTransporteLocal } from "./transport-local.js?v=19.7.0";
import { explicarError } from "./connection-status.js?v=19.7.0";
import { avisoConsulta } from "./consulta.js?v=19.7.0";
import * as E from "./game-engine.js?v=19.7.0";

async function cargarJuego(modo) {
  const [{ default: juego }, { montar }] = await Promise.all([
    import(`../${modo.modulo}?v=19.7.0`),
    import("./partida-ui.js?v=19.7.0"),
  ]);
  return { juego, montar };
}
const volver = (destino, datos, texto = "← Volver") => { const b = el("button", { type: "button", class: "volver" }, texto); b.addEventListener("click", () => regresar(destino, datos)); return b; };
const tarjetaError = (app, titulo, texto, boton, alClic) => {
  const b = el("button", { type: "button", class: "btn play" }, boton); b.addEventListener("click", alClic);
  app.append(el("section", { class: "tarjeta", role: "alert" }, el("h1", {}, titulo), el("p", {}, texto), b));
};

/* ---------- Un solo celular: elegir rondas ---------- */
export async function pintarPartidaAjustes(app, { modo: modoId, desdeGuia, descansan } = {}, contexto = { vigente: () => true }) {
  const sesion = estado.local, seleccion = { juegoGuia: modoId, descansan };
  const caja = el("section", { class: "tarjeta" }, desdeGuia ? volver("local-jugadores", seleccion) : volver("catalogo", { modalidad: "local" }));
  app.append(caja);
  let modo, todos, utiles, ajustes, grupo;
  let actual = opciones();
  try {
    modo = (await cargarModos()).find(m => m.id === modoId);
    if (!modo?.modalidades.includes("local")) {
      caja.append(el("h1", {}, "Juego no disponible en un solo celular"));
      return;
    }
    if (!contexto.vigente()) return;
    Object.assign(seleccion, { titulo: modo.nombre, min: modo.min, max: modo.max });
    const participantes = grupoLocal(sesion?.jugadores || [], descansan, modo);
    if (participantes.faltan || participantes.sobran) {
      return ir("local-jugadores", seleccion, { reemplazar: true });
    }
    grupo = participantes.grupo;
    [todos, ajustes] = await Promise.all([cargarContenido(modo), cargarAjustes()]);
    if(modo.mesa)return await (await import("./mesa-ui.js?v=19.7.0")).localMesa(app,modo,grupo,todos,ajustes,contexto,desdeGuia ? seleccion : null);
    utiles = mazoPartida(todos, { ...actual, jugadores: grupo.length, modalidad: "local" });
  } catch (err) { console.error("[Fiesta Party] Contenido:", err); caja.append(el("h1", {}, "No se pudo cargar el juego"), el("p", { role: "alert" }, err.message)); return; }

  if (!contexto.vigente()) return;
  const porTurnos = modo.id === "verdad-o-reto";
  const inicial = () => porTurnos ? 3 : E.rondasIniciales(capacidad(utiles));
  let n = inicial();
  const num = el("strong", { class: "num-rondas", "aria-live": "polite" }), menos = el("button", { type: "button", class: "icono", "aria-label": "Una ronda menos" }, "−"), mas = el("button", { type: "button", class: "icono", "aria-label": "Una ronda más" }, "+");
  const rapidas=el("div");
  const panel={}, controles = el("div"), cantidad = el("small");
  const pintarSelector = () => {
    controles.replaceChildren(selectorAjustes(ajustes, actual, true, nuevo => {
      actual = nuevo;
      utiles = mazoPartida(todos, { ...actual, jugadores: grupo.length, modalidad: "local" });
      n = inicial();
      pintarSelector();
      pintar();
    }, modo.id,panel));
  };
  const pintar = () => {
    n = capacidad(utiles) ? E.limitarRondas(n, capacidad(utiles)) : 0;
    cantidad.textContent = capacidad(utiles) ? (porTurnos ? "" : "de " + capacidad(utiles) + " preguntas") : "No hay preguntas para esta combinación.";
    empezar.disabled = iniciando || !capacidad(utiles); menos.disabled = n <= 1; mas.disabled = !capacidad(utiles) || n >= E.rondasMaximas(capacidad(utiles));
    rapidas.replaceChildren(...(capacidad(utiles)?[atajosRondas(E.rondasMaximas(capacidad(utiles)),n,valor=>{n=valor;pintar();})]:[]));
    num.textContent = String(n); menos.setAttribute("aria-disabled", String(n <= 1)); mas.setAttribute("aria-disabled", String(n >= E.rondasMaximas(capacidad(utiles)))); };
  menos.addEventListener("click", () => { n = E.limitarRondas(n - 1, capacidad(utiles)); pintar(); });
  mas.addEventListener("click", () => { n = E.limitarRondas(n + 1, capacidad(utiles)); pintar(); });
  let iniciando = false;
  const empezar = el("button", { type: "button", class: "btn play" }, "Empezar");
  empezar.addEventListener("click", async () => {
    if (!capacidad(utiles) || iniciando || !(await confirmarGrupo(actual,contexto))) return;
    iniciando = true; empezar.disabled = true;
    const elegibles = utiles, cantidad = porTurnos ? n * grupo.length : n;
    try {
      const { juego, montar } = await cargarJuego(modo);
      if (!contexto.vigente()) return;
      await iniciarConMazo(elegibles, cantidad, orden => {
        if (!contexto.vigente()) throw new Error("Pantalla cerrada");
        sesion.partida = { intensidad:actual.intensidad, modoId, modo, juego, montar, todos: elegibles, n: cantidad, transporte: crearTransporteLocal({ items: orden, jugadores: grupo, juego }) };
      });
      if (contexto.vigente()) ir("partida-local", { modo: modoId });
    } catch (err) { console.error(err); iniciando = false; pintar(); }
  });
  pintarSelector();
  pintar();
  caja.classList.add("preparacion");
  caja.append(el("h1", {}, modo.nombre), el("details",{class:"grupo-local"},
    el("summary",{},grupo.length+" jugadores"),el("p",{},grupo.map(j => j.nombre).join(", "))),
    ...(["yo-nunca-nunca","a-o-b"].includes(modoId) && grupo.length >= 4
      ? [el("small",{},avisoConsulta+" Pasen el celular para votar. Quien anota ya conoce las respuestas.")] : []),
    controles, el("div", { class: "rondas" }, el("span", {}, "Rondas"), menos, num, mas, cantidad), rapidas, el("div",{class:"pie-inicio"},empezar));
}

/* ---------- Un solo celular: la partida ---------- */
export function pintarPartidaLocal(app, { modo: modoId } = {}, contexto = { vigente: () => true, alSalir }) {
  const p = estado.local && estado.local.partida;
  if (!p || p.modoId !== modoId) return tarjetaError(app, "No encontramos la partida", "Elige el modo otra vez para empezar.", "Elegir un modo", () => ir("catalogo", { modalidad: "local" }));
  const salir = () => { estado.local.partida = null; ir("menu"); };
  p.montar({ app, transporte: p.transporte, juego: p.juego, modo: p.modo, contexto, acciones: { intensidad:p.intensidad, terminar: salir, salirMenu: salir, otraVez: async () => (await confirmarGrupo({ intensidad: p.todos.some(i => i.intensity === 3) ? 3 : 1 },contexto)) && iniciarConMazo(p.todos, p.n, orden => p.transporte.reiniciar(orden)) } });
}

/* ---------- En línea: la partida ---------- */
export async function pintarPartidaOnline(app, { codigo } = {}, contexto = { vigente: () => true, alSalir }) {
  const carga = el("section", { class: "tarjeta" }, el("div", { class: "spinner", "aria-hidden": "true" }), el("h1", { role: "status" }, "Entrando a la partida…"));
  app.append(carga);
  try {
    let T, S;
    try { [T, S] = await Promise.all([import("./transport-online.js?v=19.7.0"), import("./rooms.js?v=19.7.0")]); }
    catch (err) { throw Object.assign(new Error("firebase"), { code: "no-carga-firebase", detail: err && err.message }); }
    const meta = await T.leerMeta(codigo);
    if (!contexto.vigente()) return;
    if (!meta) { carga.remove(); return tarjetaError(app, "La sala se cerró", "Ya no existe esa sala.", "Volver al menú", () => ir("menu")); }
    const modo = (await cargarModos()).find(m => m.id === meta.game);
    if (!modo) { carga.remove(); return tarjetaError(app, "Falta elegir el modo", "El anfitrión todavía no eligió a qué jugar.", "Volver a la sala", () => ir("lobby", { codigo })); }
    if(modo.mesa)return await (await import("./mesa-online.js?v=19.7.0")).jugarMesa(app,codigo,modo,contexto,meta.created);
    const [items, { juego, montar }] = await Promise.all([cargarContenido(modo), cargarJuego(modo)]);
    if (!contexto.vigente()) return;
    const transporte = await T.crearTransporteOnline(codigo, { items, juego });
    if (!contexto.vigente()) return;
    const relevo = S.vigilarRelevo(codigo);
    carga.remove();
    montar({ app, transporte, juego, modo, contexto, acciones: {
      consulta:T.consultaPrivada, misiones:T.canalMisiones(codigo), canal: S.canalReacciones?.(codigo), codigo,
      rechazarAdultos: async () => {
        await S.salirDeSala(codigo);
        if (contexto.vigente()) ir("menu", {}, { reemplazar: true });
      },
      relevo, terminar: () => transporte.reiniciar(), otraVez: () => transporte.reiniciar(),
      salirMenu: () => ir("menu"), alLobby: () => ir("lobby", { codigo }, { reemplazar: true }),
      alSalir: motivo => { if (!contexto.vigente()) return; olvidarSala(); S.detenerPresencia(); ir("pronto", { titulo: motivo === "expulsado" ? "Saliste de la sala" : "La sala se cerró", texto: motivo === "expulsado" ? "El anfitrión te sacó de la sala." : "Ya no hay nadie en esa sala o no se puede abrir.", sinChip: true }); }
    } });
  } catch (err) {
    if (!contexto.vigente()) return;
    console.error("[Fiesta Party] Partida en línea:", err);
    carga.remove();
    const { titulo, ayuda } = err && err.code ? explicarError(err) : { titulo: "No se pudo abrir la partida", ayuda: err.message };
    tarjetaError(app, titulo, ayuda, "Volver al menú", () => ir("menu"));
  }
}
