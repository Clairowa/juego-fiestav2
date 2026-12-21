// Selección del grupo y turnos locales. Funciona sin Firebase.
import { el, conSvg } from "./dom.js?v=19.7.0";
import { ir, alSalir, regresar } from "./navigation.js?v=19.7.0";
import { estado, cargarListaLocal, guardarListaLocal } from "./state.js?v=19.7.0";
import { svg, normalizar } from "./characters.js?v=19.7.0";
import { cargarModos } from "./catalog.js?v=19.7.0";
import * as L from "./local-game.js?v=19.7.0";
import { MAX_NOMBRE, grupoLocal } from "./players.js?v=19.7.0";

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
  const { min = L.MIN_JUGADORES, max = L.MAX_JUGADORES, juegoGuia, volverA } = datos;
  const fichas = new Map();
  let lista = sesion.jugadores, borrador = null;
  let descansan = lista.filter(j => datos.descansan?.includes(j.id)).map(j => j.id);
  const participantes = () => grupoLocal(lista, descansan, { min, max });

  const regreso = volverA ? botonVolver(volverA, { modo: datos.modo }, "← Volver a la partida")
    : juegoGuia ? botonVolver("catalogo", { consulta: true, reglas: juegoGuia })
    : botonVolver(datos.desdeModalidad ? "modalidad" : "menu");
  const boton = (texto, clase, fn) => {
    const b = el("button", { type: "button", class: clase }, texto);
    b.onclick = fn;
    return b;
  };
  const titulo = el("h1");
  const entrada = el("input", { id:"nuevo-jugador", type:"text", maxlength:MAX_NOMBRE, placeholder:"Nombre",
    autocomplete:"off", enterkeyhint:"next", "aria-label":"Nombre del jugador", "aria-describedby":"error-jugador" });
  const alta = el("div", { class:"fila-agregar" }, entrada, boton("Agregar","btn play agregar",sumar));
  const error = el("p", { class:"error-msg", id:"error-jugador", role:"alert" });
  const aviso = el("p", { class:"nota-grupo", role:"status" });
  const conteo = el("strong", { class:"conteo", "aria-live":"polite" });
  const ayuda = el("p", { class:"ayuda-grupo" });
  const ul = el("ul", { class:"jugadores-local", "aria-label":"Jugadores" });
  const editar = boton("Editar", "btn sec", () => edicion(lista.map(j => ({ ...j }))));
  const mezclar = boton("Mezclar", "btn sec", () => {
    guardar(L.mezclarLista(lista, Math.random, descansan));
    pintar();
    ul.scrollTop = 0;
    aviso.textContent = "Orden mezclado.";
  });
  const reiniciar = boton("Empezar desde cero", "btn sec", () => {
    const yo = estado.perfil && normalizar(estado.perfil.personaje);
    edicion(yo ? [L.crearJugador(estado.perfil.nombre, yo)] : []);
    aviso.textContent = "Guarda para reiniciar el grupo o cancela para recuperarlo.";
  });
  const cancelar = boton("Cancelar", "btn sec", () => edicion(null));
  const continuar = boton(volverA ? "Guardar y volver a la partida" : "Continuar", "btn play", avanzar);
  const guardarEdicion = boton("Guardar cambios", "btn play", () => {
    const resultado = L.validarEdicion(borrador);
    if (resultado.error) {
      const campo = fichas.get(resultado.id).campo;
      campo.focus();
      campo.setAttribute("aria-invalid","true");
      error.textContent = resultado.error;
      return;
    }
    guardar(resultado.lista);
    edicion(null);
    aviso.textContent = "Cambios guardados.";
  });
  const caja = el("section", { class:"tarjeta ancho seleccion-local" },
    el("header", {}, regreso, ...(datos.titulo ? [el("span", {class:"chip pronto"}, datos.titulo)] : [])),
    titulo, alta, error, el("div", {class:"estado-grupo"}, conteo, el("span", {}, min+"–"+max+" jugadores")),
    ayuda, ul, aviso, el("div", {class:"fila-botones"}, mezclar, editar, reiniciar, cancelar), continuar, guardarEdicion);
  app.append(caja);

  function guardar(nueva) {
    lista = sesion.jugadores = nueva;
    descansan = descansan.filter(id => lista.some(j => j.id === id));
    guardarListaLocal(lista);
  }

  function edicion(nueva) {
    borrador = nueva;
    caja.classList.toggle("editando", !!borrador);
    titulo.textContent = borrador ? "Editar grupo" : "¿Quiénes juegan?";
    mezclar.hidden = editar.hidden = continuar.hidden = !!borrador;
    reiniciar.hidden = cancelar.hidden = guardarEdicion.hidden = !borrador;
    error.textContent = aviso.textContent = "";
    pintar();
    ul.scrollTop = 0;
  }

  function tocar(id) {
    if (borrador) {
      borrador = L.cambiarPersonaje(borrador, id);
    } else if (juegoGuia) {
      descansan = descansan.includes(id) ? descansan.filter(x => x !== id) : [...descansan, id];
    } else return editar.click();
    aviso.textContent = "";
    pintar();
  }

  function ficha(j) {
    const b = boton("", "miembro", () => tocar(j.id));
    const nombre = el("strong", {class:"nombre"});
    b.append(nombre);
    const fila = el("li", {class:"jl"}, b);
    return { b, nombre, fila };
  }

  function controles(f, j) {
    const campo = el("input", { type:"text", maxlength:MAX_NOMBRE, autocomplete:"off", value:j.nombre,
      "aria-label":"Nombre de "+j.nombre, "aria-describedby":"error-jugador" });
    campo.oninput = () => {
      borrador.find(p => p.id === j.id).nombre = campo.value;
      campo.removeAttribute("aria-invalid");
      error.textContent = "";
    };
    const quitar = boton("Quitar", "icono quitar", () => {
      borrador = L.quitarJugador(borrador, j.id);
      error.textContent = "";
      pintar();
    });
    quitar.setAttribute("aria-label","Quitar a "+j.nombre);
    f.fila.append(campo, quitar);
    f.campo = campo;
    f.b.removeAttribute("aria-pressed");
    f.b.setAttribute("aria-label","Cambiar el personaje de "+j.nombre);
  }

  function pintar() {
    const personas = borrador || lista;
    for (const [id, f] of fichas) if (!personas.some(j => j.id === id)) {
      f.fila.remove();
      fichas.delete(id);
    }
    personas.forEach((j, i) => {
      let f = fichas.get(j.id);
      if (!f) {
        f = ficha(j);
        fichas.set(j.id, f);
      }
      if (f.personaje !== j.personaje) {
        const dibujo = conSvg("span", {class:"av", "aria-hidden":"true"}, svg(j.personaje));
        if (f.av) f.av.replaceWith(dibujo);
        else f.b.prepend(dibujo);
        f.av = dibujo;
        f.personaje = j.personaje;
      }
      if (borrador) {
        if (!f.campo) controles(f, j);
      } else {
        if (f.campo) {
          f.fila.replaceChildren(f.b);
          f.campo = null;
        }
        const juega = !descansan.includes(j.id);
        if (f.nombre.textContent !== j.nombre) f.nombre.textContent = j.nombre;
        if (juegoGuia && f.b.getAttribute("aria-pressed") !== String(juega)) f.b.setAttribute("aria-pressed", String(juega));
        const etiqueta = juegoGuia ? j.nombre + (juega ? ", juega" : ", descansa") : "Editar a "+j.nombre;
        if (f.b.getAttribute("aria-label") !== etiqueta) f.b.setAttribute("aria-label", etiqueta);
      }
      if (ul.children[i] !== f.fila) ul.insertBefore(f.fila, ul.children[i] || null);
    });
    const { grupo, faltan, sobran } = participantes();
    alta.hidden = !!borrador || lista.length >= L.MAX_JUGADORES;
    editar.disabled = !lista.length;
    mezclar.disabled = grupo.length < 2;
    continuar.disabled = !!(faltan || sobran);
    conteo.textContent = borrador || !descansan.length ? personas.length+" en el grupo"
      : (grupo.length === 1 ? "Juega " : "Juegan ")+grupo.length+" de "+lista.length;
    ayuda.textContent = borrador ? "Edita los nombres o toca un retrato para cambiarlo."
      : sobran === 1 ? "Elige a alguien para que descanse."
      : sobran ? "Elige a "+sobran+" para que descansen."
      : faltan === 1 ? "Falta una persona para empezar."
      : faltan ? "Faltan "+faltan+" personas para empezar."
      : juegoGuia ? "Toca para descansar o volver al juego." : "Toca un personaje para editar el grupo.";
  }

  function sumar() {
    if (borrador || lista.length >= L.MAX_JUGADORES) return;
    const r = L.agregarJugador(lista, entrada.value);
    if (r.error) {
      error.textContent = "Escribe un nombre.";
      entrada.setAttribute("aria-invalid","true");
      entrada.focus();
      return;
    }
    error.textContent = aviso.textContent = entrada.value = "";
    entrada.removeAttribute("aria-invalid");
    guardar(r.lista);
    pintar();
    ul.scrollTop = ul.scrollHeight;
    if (r.renombrado) aviso.textContent = "Nombre repetido. Se agregó como "+r.jugador.nombre+".";
    if (!alta.hidden) entrada.focus();
  }

  function avanzar() {
    if (continuar.disabled || borrador) return;
    if (volverA) {
      if (sesion.turnos && L.sincronizarTurnos(sesion.turnos, lista).eraActual) sesion.turnos.siguiente();
      return ir(volverA, { modo: datos.modo });
    }
    estado.modalidad = "local";
    if (!juegoGuia) return ir("catalogo", { modalidad:"local" });
    // Atrás recupera esta selección. Entrar desde el catálogo vuelve a incluir a todos.
    try {
      const marca = history.state;
      if (marca?.n === "local-jugadores") history.replaceState({ ...marca, d:{ ...datos, descansan } }, "");
    } catch { /* El historial es opcional. */ }
    ir("partida-ajustes", { modo:juegoGuia, desdeGuia:true, descansan });
  }

  entrada.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) sumar(); };
  entrada.oninput = () => { error.textContent = ""; entrada.removeAttribute("aria-invalid"); };
  edicion(null);
  if (lista.length < min) entrada.focus();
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
