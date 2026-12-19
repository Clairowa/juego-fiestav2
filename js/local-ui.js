// Pantallas de un solo celular (Etapa 5): quiénes juegan y a quién le toca. No usa Firebase.
// La lógica está en local-game.js; la tarjeta de contenido de la partida la llenará el motor de juegos (Etapa 6).
import { el, conSvg } from "./dom.js?v=17.1.2";
import { ir, alSalir, regresar } from "./navigation.js?v=17.1.2";
import { estado, cargarListaLocal, guardarListaLocal } from "./state.js?v=17.1.2";
import { svg, normalizar } from "./characters.js?v=17.1.2";
import { cargarModos } from "./catalog.js?v=17.1.2";
import * as L from "./local-game.js?v=17.1.2";
import { MAX_NOMBRE } from "./players.js?v=17.1.2";

const botonVolver = (destino, datos, texto = "← Volver") => {
  const b = el("button", { type: "button", class: "volver" }, texto);
  b.addEventListener("click", () => regresar(destino, datos));
  return b;
};

// La sesión local vive en memoria mientras la app esté abierta. La lista de jugadores se recuerda para la próxima vez.
export function asegurarSesionLocal() {
  if (estado.local) return estado.local;
  let jugadores = L.restaurarLista(cargarListaLocal());
  if (!jugadores.length && estado.perfil) {
    const personaje = normalizar(estado.perfil.personaje);
    if (personaje) jugadores = [L.crearJugador(estado.perfil.nombre, personaje)];
  }
  estado.local = { jugadores, turnos: null, modo: null };
  return estado.local;
}

/* ---------- ¿Quiénes juegan? ---------- */
export function pintarLocalJugadores(app, datos = {}) {
  const sesion = asegurarSesionLocal();
  const min = datos.min || L.MIN_JUGADORES, max = datos.max || L.MAX_JUGADORES;
  const volverA = datos.volverA || null; // "local-partida" cuando se editan jugadores en plena partida
  let lista = sesion.jugadores, avisoT = null;

  const entrada = el("input", { id: "nuevo-jugador", type: "text", maxlength: String(MAX_NOMBRE), placeholder: "Nombre", autocomplete: "off", "aria-describedby": "error-jugador" });
  const agregar = el("button", { type: "button", class: "btn play agregar" }, "Agregar");
  const error = el("p", { class: "error-msg", id: "error-jugador", role: "alert" });
  const conteo = el("p", { class: "conteo" });
  const ul = el("ul", { class: "jugadores-local", "aria-label": "Jugadores" });
  const aviso = el("p", { class: "aviso-lobby", role: "status" });
  const regreso = volverA ? botonVolver(volverA, { modo: datos.modo }, "← Volver a la partida")
    : datos.juegoGuia ? botonVolver("catalogo", { consulta: true, reglas: datos.juegoGuia })
    : botonVolver(datos.desdeModalidad ? "modalidad" : "menu");
  const continuar = el("button", { type: "button", class: "btn play" }, volverA ? "Guardar y volver a la partida" : "Continuar");
  const mezclar = el("button", { type: "button", class: "btn sec" }, "Mezclar el orden");
  const desdeCero = el("button", { type: "button", class: "btn sec" }, "Empezar desde cero");
  const anunciar = t => { aviso.textContent = t; clearTimeout(avisoT); avisoT = setTimeout(() => { aviso.textContent = ""; }, 3500); };

  function guardar(nueva) { lista = nueva; sesion.jugadores = nueva; guardarListaLocal(nueva); pintar(); }

  function pintar() {
    ul.replaceChildren();
    lista.forEach((j, i) => {
      const cambiar = el("button", { type: "button", class: "icono", "aria-label": `Cambiar el personaje de ${j.nombre}` }, "Cambiar");
      const quitar = el("button", { type: "button", class: "icono quitar", "aria-label": `Quitar a ${j.nombre}` }, "Quitar");
      cambiar.addEventListener("click", () => guardar(L.cambiarPersonaje(lista, j.id)));
      quitar.addEventListener("click", () => { guardar(L.quitarJugador(lista, j.id)); anunciar(`${j.nombre} salió de la lista.`); entrada.focus(); });
      ul.append(el("li", { class: "jl" },
        el("span", { class: "num", "aria-hidden": "true" }, String(i + 1)),
        conSvg("div", { class: "av" }, svg(j.personaje, j.nombre)),
        el("strong", { class: "nombre" }, j.nombre), cambiar, quitar));
    });
    const faltan = Math.max(0, min - lista.length);
    conteo.textContent = `${lista.length} de ${max} jugadores` + (faltan ? ` · agrega ${faltan} más para empezar` : "");
    continuar.setAttribute("aria-disabled", String(lista.length < min || lista.length > max));
    mezclar.setAttribute("aria-disabled", String(lista.length < 2));
  }

  function sumar() {
    error.textContent = ""; entrada.removeAttribute("aria-invalid");
    if (lista.length >= max) { error.textContent = `Este juego admite hasta ${max} personas.`; return; }
    const r = L.agregarJugador(lista, entrada.value);
    if (r.error) {
      error.textContent = r.error === "lleno" ? `Ya son ${L.MAX_JUGADORES} jugadores, el máximo.` : "Escribe un nombre.";
      entrada.setAttribute("aria-invalid", "true"); entrada.focus(); return;
    }
    entrada.value = "";
    guardar(r.lista);
    anunciar(r.renombrado ? `Ya había alguien con ese nombre: quedó como ${r.jugador.nombre}.` : `${r.jugador.nombre} se unió.`);
    entrada.focus();
  }

  agregar.addEventListener("click", sumar);
  entrada.addEventListener("keydown", e => { if (e.key === "Enter") sumar(); });
  entrada.addEventListener("input", () => { error.textContent = ""; entrada.removeAttribute("aria-invalid"); });
  mezclar.addEventListener("click", () => { if (lista.length >= 2) { guardar(L.mezclarLista(lista)); anunciar("Orden mezclado."); } });
  desdeCero.addEventListener("click", () => {
    const yo = estado.perfil && normalizar(estado.perfil.personaje);
    guardar(yo ? [L.crearJugador(estado.perfil.nombre, yo)] : []);
    anunciar("Lista reiniciada."); entrada.focus();
  });
  continuar.addEventListener("click", () => {
    if (lista.length > max) { anunciar(`Este juego admite hasta ${max} personas.`); return; }
    if (lista.length < min) { anunciar(`Faltan ${min - lista.length} jugador${min - lista.length > 1 ? "es" : ""} para empezar.`); return; }
    if (volverA) {
      if (sesion.turnos && L.sincronizarTurnos(sesion.turnos, lista).eraActual) sesion.turnos.siguiente();
      ir(volverA, { modo: datos.modo });
    } else { estado.modalidad = "local"; if(datos.juegoGuia)ir("partida-ajustes", { modo: datos.juegoGuia, desdeGuia: true });else ir("catalogo", { modalidad: "local" }); }
  });
  alSalir(() => clearTimeout(avisoT));

  app.append(el("section", { class: "tarjeta ancho" },
    regreso,
    ...(datos.titulo ? [el("strong", {}, datos.titulo)] : []),
    el("h1", {}, "¿Quiénes juegan?"),
    el("p", {}, `Escribe el nombre de cada persona (de ${min} a ${max}). Cada una recibe un personaje al azar.`),
    el("div", { class: "fila-agregar" }, el("label", { for: "nuevo-jugador", class: "solo-lectores" }, "Nombre del jugador"), entrada, agregar),
    error, conteo, ul, el("div", { class: "fila-botones" }, mezclar, desdeCero), continuar, aviso));
  pintar();
  entrada.focus();
}

/* ---------- Partida: a quién le toca ---------- */
export async function pintarLocalPartida(app, datos = {}, contexto = { vigente: () => true, alSalir }) {
  const sesion = estado.local;
  if (!sesion || sesion.jugadores.length < L.MIN_JUGADORES) {
    const ir1 = el("button", { type: "button", class: "btn play" }, "Agregar jugadores");
    ir1.addEventListener("click", () => ir("local-jugadores"));
    app.append(el("section", { class: "tarjeta" }, el("h1", {}, "Faltan los jugadores"), el("p", {}, "Primero dinos quiénes juegan."), ir1));
    return;
  }
  const modoId = datos.modo || null;
  if (!sesion.turnos || sesion.modo !== modoId) { sesion.turnos = L.crearTurnos(sesion.jugadores.map(j => j.id)); sesion.modo = modoId; }
  const turnos = sesion.turnos;
  if (!turnos.estado().actual) turnos.alAzar(); // empieza alguien al azar
  let modo = null;
  try { modo = (await cargarModos()).find(m => m.id === modoId) || null; } catch { /* se muestra sin el nombre */ }
  if (!contexto.vigente()) return;
  const nombreModo = modo ? modo.nombre : "la partida";
  const porId = id => sesion.jugadores.find(j => j.id === id);

  const chipRonda = el("span", { class: "chip suave" });
  const avatar = el("div", { class: "avatar-turno" });
  const nombre = el("h1", { class: "nombre-turno", "aria-live": "polite" });
  const pendientes = el("div", { class: "pendientes", "aria-label": "Quién ya jugó en esta ronda" });
  const siguiente = el("button", { type: "button", class: "btn play" }, "Siguiente");
  const azar = el("button", { type: "button", class: "btn sec" }, "Elegir al azar");
  const terminar = el("button", { type: "button", class: "btn sec" }, "Terminar");
  const cambiar = el("button", { type: "button", class: "btn sec" }, "Cambiar jugadores");
  let confirmando = false;

  function pintar(pop) {
    const e = turnos.estado(), j = porId(e.actual);
    chipRonda.textContent = `Ronda ${e.ronda}`;
    nombre.textContent = j ? `Le toca a ${j.nombre}` : "";
    avatar.innerHTML = j ? svg(j.personaje, j.nombre) : "";
    if (pop) { avatar.classList.remove("pop"); void avatar.offsetWidth; avatar.classList.add("pop"); }
    pendientes.replaceChildren(...sesion.jugadores.map(p => {
      const hecho = e.pasaron.includes(p.id) && p.id !== e.actual;
      return conSvg("span", { class: "mini-av" + (p.id === e.actual ? " ahora" : hecho ? " hecho" : ""), title: p.nombre, role: "img", "aria-label": `${p.nombre}${p.id === e.actual ? ", le toca ahora" : hecho ? ", ya jugó" : ", falta"}` }, svg(p.personaje, p.nombre));
    }));
  }
  siguiente.addEventListener("click", () => { turnos.siguiente(); pintar(true); });
  azar.addEventListener("click", () => { turnos.alAzar(); pintar(true); });
  cambiar.addEventListener("click", () => ir("local-jugadores", { volverA: "local-partida", modo: modoId }));
  terminar.addEventListener("click", () => {
    if (!confirmando) {
      confirmando = true; terminar.textContent = "¿Seguro? Toca otra vez para terminar";
      setTimeout(() => { confirmando = false; terminar.textContent = "Terminar"; }, 4000);
      return;
    }
    sesion.turnos = null; sesion.modo = null;
    ir("menu");
  });

  // Que la pantalla no se apague mientras se pasan el celular (donde el navegador lo permite).
  let candado = null, activo = true;
  const pedirCandado = async () => {
    try { if (activo && navigator.wakeLock && !candado) { const nuevo = await navigator.wakeLock.request("screen"); if (!activo) { await nuevo.release(); return; } candado = nuevo; nuevo.addEventListener && nuevo.addEventListener("release", () => { if (candado === nuevo) candado = null; }); } }
    catch { candado = null; }
  };
  const alVolver = () => { if (document.visibilityState === "visible") pedirCandado(); };
  document.addEventListener("visibilitychange", alVolver);
  pedirCandado();
  contexto.alSalir(() => { activo = false; document.removeEventListener("visibilitychange", alVolver); if (candado && candado.release) { try { candado.release(); } catch { /* ya liberado */ } } candado = null; });

  app.append(el("section", { class: "tarjeta ancho turno" },
    el("div", { class: "barra-turno" }, chipRonda, el("span", { class: "chip pronto" }, nombreModo)),
    el("div", { class: "escena-turno" }, el("div", { class: "rayos", "aria-hidden": "true" }), avatar),
    nombre,
    el("div", { class: "carta-contenido", role: "region", "aria-label": "Contenido de la partida" }, el("p", {}, `Aquí aparecerá la pregunta o el reto de «${nombreModo}».`)),
    siguiente, azar,
    el("p", { class: "conteo" }, "Ya jugaron en esta ronda:"), pendientes,
    el("div", { class: "fila-botones" }, cambiar, terminar)));
  pintar(false);
}
