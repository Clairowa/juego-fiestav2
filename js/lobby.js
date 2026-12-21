import { portada, avisoGrupo, arte } from "./portada.js?v=19.8.0";
import { avisoConsulta } from "./consulta.js?v=19.8.0";
// Pantallas de las salas (Etapa 4): crear sala, unirse con código y lobby. La parte de Firebase está en rooms.js.
import { panelAjustes, atajosRondas, cargarAjustes, opciones, resumenMazo, selectorAjustes, confirmarGrupo } from "./ajustes-partida.js?v=19.8.0";
import { el } from "./dom.js?v=19.8.0";
import { ir, alSalir, regresar } from "./navigation.js?v=19.8.0";
import { estado, olvidarSala } from "./state.js?v=19.8.0";
import { salaViva } from "./sala-viva.js?v=19.8.0";
import { cargarModos } from "./catalog.js?v=19.8.0";
import { explicarError } from "./connection-status.js?v=19.8.0";
import * as S from "./rooms.js?v=19.8.0";
import * as T from "./transport-online.js?v=19.8.0";
import * as E from "./game-engine.js?v=19.8.0";
import { cargarContenido, mazoPartida, iniciarConMazo, capacidad, firma, OPCIONES_POR_DEFECTO } from "./content-manager.js?v=19.8.0";

const CARDS = "fiesta-cards";
const MENSAJES_SALA = {
  "codigo-invalido": ["El código no es válido", "El código tiene 4 letras. Revísalo e inténtalo otra vez."],
  "no-existe": ["No encontramos esa sala", "Revisa el código. Puede que la sala ya se haya cerrado."],
  "llena": ["La sala está llena", `Solo caben ${S.MAX_JUGADORES} jugadores.`],
  "ya-empezo": ["Esa partida ya empezó", "Pídele al anfitrión que te deje entrar en la próxima."],
  "no-pudo-entrar": ["No pudimos entrar a la sala", "La sala cambió mientras entrabas. Inténtalo de nuevo."],
  "reglas": ["Firebase no dejó guardar la sala", "Casi siempre significa que las reglas de seguridad todavía no están publicadas en el proyecto de Firebase (ver README). Inténtalo otra vez."]
};
function explicar(err) {
  if (err instanceof S.SalaError && MENSAJES_SALA[err.code]) { const [titulo, ayuda] = MENSAJES_SALA[err.code]; return { titulo, ayuda, codigo: err.code }; }
  return explicarError(err);
}
const botonVolver = (destino, datos, texto = "← Volver") => {
  const b = el("button", { type: "button", class: "volver" }, texto);
  b.addEventListener("click", () => regresar(destino, datos));
  return b;
};

/* ---------- Crear sala ---------- */
export function pintarSalaNueva(app, { juego = null } = {}, contexto = { vigente: () => true }) {
  const caja = el("section", { class: "tarjeta" }, botonVolver("menu"));
  app.append(caja);
  const crear = async () => {
    caja.replaceChildren(botonVolver("menu"), el("div", { class: "spinner", "aria-hidden": "true" }), el("h1", { role: "status" }, "Creando tu sala…"));
    try {
      if (juego && !(await cargarModos()).some(m => m.id === juego && m.modalidades.includes("online"))) {
        if (contexto.vigente()) ir("catalogo", {consulta:true, reglas:juego}, {reemplazar:true});
        return;
      }
      if (!contexto.vigente()) return;
      const codigo = await S.crearSala(estado.perfil, { juego });
      if (contexto.vigente()) ir("lobby", { codigo });
    } catch (err) {
      console.error("[Fiesta Party] Crear sala:", err);
      const { titulo, ayuda, codigo } = explicar(err);
      const otra = el("button", { type: "button", class: "btn play" }, "Intentar de nuevo");
      otra.addEventListener("click", crear);
      caja.replaceChildren(botonVolver("menu"), el("h1", {}, titulo), el("p", { role: "alert" }, ayuda), otra,
        el("details", {}, el("summary", {}, "Detalles técnicos"), el("code", {}, `${codigo}${err && err.message ? ": " + err.message : ""}`)));
    }
  };
  crear();
}

/* ---------- Unirse con código ---------- */
export function pintarUnirse(app, datos = {}, contexto = { vigente: () => true }) {
  const { codigo = "", auto = false } = datos;
  delete datos.auto; // se usa una sola vez: así el botón "atrás" no vuelve a intentar entrar solo
  const entrada = el("input", { id: "codigo", type: "text", class: "codigo-entrada", maxlength: "4", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "ABCD", "aria-describedby": "error-codigo" });
  const error = el("p", { class: "error-msg", id: "error-codigo", role: "alert" });
  const entrar = el("button", { type: "button", class: "btn play" }, "Entrar");
  entrada.value = S.normalizarCodigo(codigo);
  let ocupado = false;

  async function intentar() {
    if (ocupado) return;
    error.textContent = ""; entrada.removeAttribute("aria-invalid");
    ocupado = true; entrar.setAttribute("aria-disabled", "true"); entrar.textContent = "Entrando…";
    try {
      const c = await S.unirseSala(entrada.value, estado.perfil);
      if (contexto.vigente()) ir("lobby", { codigo: c });
    } catch (err) {
      console.error("[Fiesta Party] Unirse:", err);
      if (err instanceof S.SalaError && (err.code === "no-existe" || err.code === "ya-empezo")) olvidarSala();
      const { titulo, ayuda } = explicar(err);
      error.textContent = `${titulo}. ${ayuda}`;
      entrada.setAttribute("aria-invalid", "true"); entrada.focus();
      ocupado = false; entrar.removeAttribute("aria-disabled"); entrar.textContent = "Entrar";
    }
  }
  entrada.addEventListener("input", () => { const p = entrada.selectionStart; entrada.value = S.normalizarCodigo(entrada.value); error.textContent = ""; entrada.removeAttribute("aria-invalid"); try { entrada.setSelectionRange(p, p); } catch { /* sin selección */ } });
  entrada.addEventListener("keydown", e => { if (e.key === "Enter") intentar(); });
  entrar.addEventListener("click", intentar);

  app.append(el("section", { class: "tarjeta" },
    botonVolver(datos.desdeCatalogo ? "catalogo" : "menu"),
    el("h1", {}, "Unirse a una partida"),
    el("p", {}, "Escribe el código de 4 letras que te dio el anfitrión."),
    el("label", { for: "codigo" }, "Código de la sala"), entrada, error, entrar));
  if (auto && entrada.value.length === 4) intentar(); else entrada.focus();
}

/* ---------- Lobby ---------- */
export function pintarLobby(app, { codigo }, contexto = { vigente: () => true, alSalir }) {
  const uid = S.miUid();
  let filtrosMazo = {}, consignas = true;
  let permisoMesa, comprobando=false;
  let ajustes = null, guardando = false, iniciando = false;
  let ultimo = null, modos = null, errorModos = "", info = null, cargandoInfo = null, redirigido = false, confirmando = false, avisoT = null;
  const relevo = S.vigilarRelevo(codigo);
  let claveJugadores = "";

  const aviso = el("p", { class: "aviso-lobby", role: "status" });
  const anunciar = txt => { if (!contexto.vigente()) return; aviso.textContent = txt; clearTimeout(avisoT); avisoT = setTimeout(() => { aviso.textContent = ""; }, 3500); };
  const enlace = `${location.origin}${location.pathname}?sala=${codigo}`;

  async function copiar(texto, ok) {
    try { await navigator.clipboard.writeText(texto); anunciar(ok); return; } catch { /* se prueba el método antiguo */ }
    try {
      const t = el("textarea", { readonly: "", style: "position:fixed;opacity:0" }); t.value = texto; document.body.append(t); t.select();
      const hecho = document.execCommand("copy"); t.remove();
      anunciar(hecho ? ok : "No se pudo copiar: anótalo a mano.");
    } catch { anunciar("No se pudo copiar: anótalo a mano."); }
  }
  const compartir = async () => {
    if (navigator.share) { try { await navigator.share({ title: "Fiesta Party", text: `Únete a mi sala: ${codigo}`, url: enlace }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    copiar(enlace, "Enlace copiado");
  };

  const caja = el("section", { class: "tarjeta ancho lobby" });
  const cabecera = el("div", { class: "codigo-caja" },
    el("p", {}, "Código de la sala"),
    el("div", { class: "codigo", "aria-label": `Código de la sala: ${[...codigo].join(" ")}` }, codigo));
  const bCopiar = el("button", { type: "button", class: "btn sec" }, "Copiar código");
  const bCompartir = el("button", { type: "button", class: "btn sec" }, "Compartir enlace");
  bCopiar.addEventListener("click", () => copiar(codigo, "Código copiado"));
  bCompartir.addEventListener("click", compartir);
  cabecera.append(el("div", { class: "fila-botones" }, bCopiar, bCompartir));

  const conteo = el("p", { class: "conteo" });
  const escena=salaViva(codigo,uid,contexto,compartir,anunciar);
  const modoCaja = el("section", { class: "modo-sala", "aria-label": "Modo de juego" });
  const panel={};
  const acciones = el("div", { class: "acciones" });
  const salto=el("button",{class:"btn sec salto-ajustes",type:"button"},"Juego y ajustes ↓");
  salto.onclick=()=>{
    const destino=modoCaja.querySelector(".panel-ajustes");
    (modoCaja.querySelector(".juego-sala") || modoCaja).scrollIntoView({block:"start"});
    (destino?.querySelector("summary") || modoCaja.querySelector("button"))?.focus({preventScroll:true});
  };
  caja.append(el("h1", {}, "Tu sala"), salto, cabecera, el("h2",{},"Jugadores"), conteo, escena.zona, modoCaja, acciones, aviso);
  app.append(caja);

  /* --- pintado --- */
  function pintarJugadores(est) {
    const clave = JSON.stringify([est.meta.host, est.meta.game, est.jugadores]);
    if (claveJugadores === clave) return;
    claveJugadores = clave;
    escena.pintar(est,est.meta.game===CARDS?8:S.MAX_JUGADORES);
    const enLinea = est.jugadores.filter(j => j.online).length, faltan = Math.max(0, S.MIN_JUGADORES - enLinea);
    conteo.textContent = `${est.jugadores.length} de ${est.meta.game===CARDS?8:S.MAX_JUGADORES} jugadores` + (faltan ? ` · faltan ${faltan} conectado${faltan > 1 ? "s" : ""} para empezar` : "");
  }

  let cambiando=false;
  function pintarModo(est) {
    modoCaja.replaceChildren(el("h2", {}, "¿A qué jugamos?"));
    if (!modos) { modoCaja.append(el("p", {}, errorModos || "Cargando los modos…")); return; }
    const elegido = modos.find(m => m.id === est.meta.game);
    if(panel.juego!==est.meta.game){panel.abierto=false;panel.juego=est.meta.game;}
    const n=est.jugadores.filter(j=>j.online).length;
    if(elegido) {
      const resumen=el("div",{class:"juego-sala",style:"--juego:"+elegido.color},arte(elegido),
        el("div",{},el("strong",{},elegido.nombre),el("small",{},avisoGrupo(elegido,n)+" · "+elegido.guia.tiempo)));
      modoCaja.append(resumen);
      if(est.esAnfitrion) {
        const cambiar=el("button",{type:"button",class:"btn sec","aria-expanded":String(cambiando)},cambiando?"Cerrar selección":"Cambiar juego");
        cambiar.onclick=()=>{cambiando=!cambiando;pintarModo(ultimo);};
        modoCaja.append(cambiar);
      }
    } else if(!est.esAnfitrion) modoCaja.append(el("p",{},"El anfitrión está eligiendo juego."));
    if(est.esAnfitrion && (!elegido || cambiando)) {
      const filas=el("div",{class:"cat-grid sala-grid"});
      for(const m of modos) {
        const activo=elegido?.id===m.id;
        const elegir=async()=>{
          if(iniciando || guardando) return;
          cambiando=false;
          if(activo) return pintarModo(ultimo);
          guardando=true;
          pintarAcciones(ultimo);
          try { await S.elegirJuego(codigo,m.id,est.meta.intensity); }
          catch { anunciar("No se pudo elegir el modo."); }
          finally {
            guardando=false;
            if(contexto.vigente()){ pintarModo(ultimo); pintarAcciones(ultimo); }
          }
        };
        const ficha=portada(m,m.estado==="disponible"?elegir:null,null,activo?"✓ Elegido":avisoGrupo(m,n));
        ficha.firstChild.setAttribute("aria-pressed",String(activo));
        filas.append(ficha);
      }
      modoCaja.append(filas);
    }
    if (elegido?.id === CARDS) {
      const actual = opciones(est.meta);
      const niveles = ["Normal","Picante","Con alcohol (+18)"];
      const fila = el("div",{class:"ajustes-opciones",role:"group","aria-label":"Final de Fiesta Cards"});
      niveles.forEach((nombre,i)=>{
        const intensidad = i+1;
        const b = el("button",{type:"button",class:"btn sec","aria-pressed":String(actual.intensidad===intensidad),
          disabled:!est.esAnfitrion || guardando || iniciando},nombre);
        b.onclick = async () => {
          if (guardando || iniciando || intensidad===actual.intensidad) return;
          guardando=true;
          pintarModo(ultimo); pintarAcciones(ultimo);
          try { await S.fijarAjustes(codigo,{...actual,intensidad}); }
          catch { anunciar("No se pudo guardar el nivel."); }
          finally { guardando=false; pintarModo(ultimo); pintarAcciones(ultimo); }
        };
        fila.append(b);
      });
      modoCaja.append(panelAjustes(panel, niveles[actual.intensidad-1]+" · 5 cartas · 30 s",
        el("div",{class:"ajustes-grupo"},el("strong",{},"Final de partida"),fila,
          el("p",{},actual.intensidad===1 ? "Sin dado al perder." :
            "Dado opcional de 1 a 3 shots y una posible excusa sorpresa. "+(actual.intensidad===2?"Sin alcohol.":"Solo adultos. También vale sin alcohol."))),
        el("p", {}, "Iguala el color, número o símbolo. Si no puedes, roba hasta encontrar una carta jugable."),
        el("p", {}, "Acumula +2, +4 y +5 o roba el total y pasa. Gana quien se quede sin cartas primero.")));
      return;
    }
    if (elegido && ajustes) modoCaja.append(selectorAjustes(ajustes, { ...opciones(est.meta), ...filtrosMazo, consignas }, est.esAnfitrion && !guardando && !iniciando, async nuevo => {
      if (guardando || iniciando) return;
      const { region, temas, categoria, intensidad } = nuevo;
      if (elegido.mesa) {
        // Los extras del anfitrión se transmiten al iniciar, sin escrituras por pulsación.
        if (elegido.id === "palabra-prohibida") filtrosMazo = { region, temas };
        if (elegido.id === "bomba-de-palabras") consignas = nuevo.consignas;
        const previo = opciones(est.meta);
        if (categoria === previo.categoria && intensidad === previo.intensidad) {
          pintarModo(ultimo);
          pintarAcciones(ultimo);
          return;
        }
      }
      guardando = true;
      pintarModo(ultimo); pintarAcciones(ultimo);
      try { await S.fijarAjustes(codigo, { categoria, intensidad }); }
      catch (err) { anunciar("No se pudieron guardar los ajustes."); }
      finally { guardando = false; pintarModo(ultimo); pintarAcciones(ultimo); }
    }, elegido.mesa && !["palabra-prohibida", "bomba-de-palabras"].includes(elegido.id) ? null : elegido.id,panel));
    if(elegido?.mesa){
      if(permisoMesa===undefined&&!comprobando){
        comprobando=true;
        S.admiteMesa(codigo).then(ok=>{
          comprobando=false;permisoMesa=ok;
          if(contexto.vigente()&&ultimo?.meta.state==="lobby"){pintarModo(ultimo);pintarAcciones(ultimo)}
        });
      }
      if(permisoMesa===false){
        modoCaja.append(el("p",{role:"alert"},"La sala no tiene acceso a los juegos nuevos. Comprueba la conexión y las reglas de Firebase para mesa. Puedes jugar en un solo celular."));
        const b=el("button",{class:"btn sec",type:"button"},"Comprobar de nuevo");
        b.onclick=()=>{permisoMesa=undefined;pintarModo(ultimo);pintarAcciones(ultimo)};
        modoCaja.append(b);
      }
      return;
    }
    if (elegido && info && info.id === elegido.id) {
      const turnos = elegido.id === "verdad-o-reto", grupo = est.jugadores.filter(j => j.online).length;
      const disponibles = turnos ? E.maxVueltas(grupo) : capacidad(mazoPartida(info.items, { ...opciones(est.meta), jugadores: grupo, modalidad: "online" }));
      if (!disponibles) { modoCaja.append(el("p", {}, "No hay preguntas para esta combinación.")); return; } // rondas de la partida: las ajusta el anfitrión
      const n = E.limitarRondas(est.meta.rounds == null ? (turnos ? 3 : E.rondasIniciales(disponibles)) : est.meta.rounds, disponibles);
      const cambiar = d => !iniciando && !guardando && S.fijarRondas(codigo, E.limitarRondas(n + d, disponibles)).catch(() => anunciar("No se pudo cambiar las rondas."));
      const fila = el("div", { class: "rondas" }, el("span", {}, "Rondas"));
      if (est.esAnfitrion) { const menos = el("button", { type: "button", class: "icono", "aria-label": "Una ronda menos", disabled: iniciando || guardando }, "−"), mas = el("button", { type: "button", class: "icono", "aria-label": "Una ronda más", disabled: iniciando || guardando }, "+"); menos.addEventListener("click", () => cambiar(-1)); mas.addEventListener("click", () => cambiar(1)); fila.append(menos); fila.append(el("strong", { class: "num-rondas", "aria-live": "polite" }, String(n))); fila.append(mas); }
      else fila.append(el("strong", { class: "num-rondas" }, String(n)));
      if (!turnos) fila.append(el("small", {}, `de ${disponibles} preguntas`));
      modoCaja.append(fila);
      if(est.esAnfitrion) modoCaja.append(atajosRondas(E.rondasMaximas(disponibles),n,valor=>cambiar(valor-n)));
    }
  }

  // Cuántas preguntas hay para el modo elegido (define el máximo de rondas).
  async function cargarInfo(est) {
    if (!modos || !contexto.vigente()) return;
    const modo = modos.find(m => m.id === est.meta.game);
    if (!modo || modo.id === CARDS || modo.estado !== "disponible" || info?.id === modo.id || cargandoInfo?.id === modo.id) return;
    const solicitud = { id: modo.id }; cargandoInfo = solicitud;
    try {
      const items = await cargarContenido(modo);
      if (cargandoInfo === solicitud && ultimo?.meta.game === modo.id && contexto.vigente()) info = { id: modo.id, items };
    } catch (err) {
      if (cargandoInfo === solicitud && contexto.vigente() && ultimo?.meta.game === modo.id) { console.error(err); anunciar("No se pudo leer el contenido del modo. Vuelve a elegirlo para reintentar."); }
    } finally {
      if (cargandoInfo === solicitud) {
        cargandoInfo = null;
        if (ultimo && contexto.vigente()) { pintarModo(ultimo); pintarAcciones(ultimo); }
      }
    }
  }

  function filtrosSala(est) {
    return { ...opciones(est.meta), modalidad: "online",
      jugadores: est.jugadores.filter(j => j.online).length,
      ...(est.meta.game === "palabra-prohibida" ? filtrosMazo : {}) };
  }

  function pintarAcciones(est) {
    acciones.replaceChildren();
    if (["yo-nunca-nunca","a-o-b"].includes(est.meta.game) && est.jugadores.length >= 4)
      acciones.append(el("small",{},avisoConsulta+" Las respuestas originales son accesibles técnicamente para los participantes."));
    const enLinea = est.jugadores.filter(j => j.online).length, faltan = Math.max(0, S.MIN_JUGADORES - enLinea);
    if (est.esAnfitrion) {
      const modo = modos && modos.find(m => m.id === est.meta.game);
      const cartas = modo && modo.id !== CARDS && info?.id === modo.id ? capacidad(mazoPartida(info.items, filtrosSala(est))) : null;
      if (modo?.id === "palabra-prohibida" && cartas !== null) acciones.append(resumenMazo(cartas));
      const listo = !faltan && !!modo && modo.estado === "disponible" && !guardando && !iniciando && (!modo.mesa || (permisoMesa===true && enLinea>=modo.min && enLinea<=modo.max)) && (modo.id === CARDS ? enLinea <= 8 : !!ajustes && cartas > 0);
      const iniciar = el("button", { type: "button", class: "btn play", "aria-disabled": String(!listo) }, "Iniciar partida");
      iniciar.addEventListener("click", async () => {
        if (faltan) return anunciar(`Faltan ${faltan} jugador${faltan > 1 ? "es conectados" : " conectado"} para empezar.`);
        if (!est.meta.game) return anunciar("Elige primero un modo de juego.");
        if(modo?.mesa && !permisoMesa)return anunciar("La sala todavía no tiene acceso a este modo.");
        if(modo?.mesa && (enLinea<modo.min||enLinea>modo.max))return anunciar("Se necesitan "+modo.guia.jugadores+" jugadores.");
        if (!listo) return anunciar(modo?.id===CARDS&&enLinea>8?"Fiesta Cards admite como máximo 8 jugadores conectados.":"Ese modo todavía no está listo.");
        if (guardando || iniciando) return;
        if (!(await confirmarGrupo(opciones(est.meta),contexto,modo.id===CARDS ? "El brindis es opcional. Pueden pasar o elegir una bebida sin alcohol." : undefined))) return;
        if(!contexto.vigente()) return;
        if(!iniciar.isConnected) return anunciar("La sala cambió. Revisa el grupo antes de empezar.");
        iniciando = true;
        iniciar.setAttribute("aria-disabled", "true"); pintarModo(est);
        try {
          if (modo.id === CARDS) {
            const { iniciarCards } = await import("./cards-online.js?v=19.8.0");
            if (contexto.vigente()) await iniciarCards(codigo,opciones(est.meta).intensidad);
            return;
          }
          const items = await cargarContenido(modo), utiles = mazoPartida(items, filtrosSala(est));
          if(modo.mesa){await (await import("./mesa-online.js?v=19.8.0")).iniciarMesa(codigo,modo,est,utiles,{ consignas });return}
          const grupo = modo.id === "verdad-o-reto" ? enLinea : 1;
          const rondas = grupo > 1 ? E.limitarRondas(est.meta.rounds ?? 3, E.maxVueltas(grupo)) * grupo
            : E.limitarRondas(est.meta.rounds ?? E.rondasIniciales(capacidad(utiles)), capacidad(utiles));
          const juego = (await import(`../${modo.modulo}?v=19.8.0`)).default;
          await iniciarConMazo(utiles, rondas, async orden => {
            const metaActual = await T.leerMeta(codigo);
            if (grupo > 1 && ultimo.jugadores.filter(j => j.online).length !== grupo) throw new Error("Cambió el grupo");
            if (!contexto.vigente() || !metaActual || metaActual.state !== "lobby" || ["host", "game", "category", "intensity", "rounds"].some(k => metaActual[k] !== est.meta[k])) throw new Error("La sala ya cambió.");
            await T.iniciarPartidaOnline(codigo, { ...est.meta, category: opciones(est.meta).categoria, intensity: opciones(est.meta).intensidad }, { participantes: ultimo.jugadores.filter(j=>j.online).map(j=>j.uid), ids: orden.map(i => i.id), rondas, grupo, version: firma(items), segundos: juego.segundos, turno: juego.tipoRespuesta === "turno" ? est.jugadores.find(j => j.online)?.uid : undefined });
          });
        } catch (err) { console.error("[Fiesta Party] Iniciar partida:", err); anunciar(modo.id===CARDS
            ? (/permission.denied|permission_denied/i.test(String(err?.code)+" "+String(err?.message))
              ? "Firebase rechazó el inicio de Fiesta Cards. Comprueba que publicaste las reglas v12.2 en Realtime Database."
              : "Fiesta Cards: "+(err?.message||"No se pudo iniciar. Inténtalo otra vez."))
            : modo.mesa?"No se pudo iniciar. Revisa los jugadores y las reglas de Firebase para mesa.":"No se pudo empezar la partida. Inténtalo otra vez."); iniciar.removeAttribute("aria-disabled"); } finally { iniciando = false; if (contexto.vigente() && ultimo) { pintarModo(ultimo); pintarAcciones(ultimo); } }
      });
      acciones.append(iniciar);
    } else {
      acciones.append(el("p", { class: "espera" }, "Esperando a que el anfitrión inicie la partida…"));
    }
    const salir = el("button", { type: "button", class: "btn sec" }, "Salir de la sala");
    salir.addEventListener("click", async () => {
      if (!confirmando) {
        confirmando = true; salir.textContent = "¿Seguro? Toca otra vez para salir";
        setTimeout(() => { confirmando = false; salir.textContent = "Salir de la sala"; }, 4000);
        return;
      }
      salir.setAttribute("aria-disabled", "true");
      await S.salirDeSala(codigo);
      if (contexto.vigente()) ir("menu");
    });
    acciones.append(salir);
  }

  /* --- tareas del anfitrión y relevo --- */
  function revisar(est) {
    if (est.esAnfitrion) {
      S.exceso(est.jugadores, est.meta.host).forEach(u => S.expulsar(codigo, u).catch(() => {}));
      S.jugadoresCaducados(est).forEach(u => S.expulsarCaducado(codigo, u).catch(() => {}));
    } // por si entraron dos a la vez en el último cupo
    relevo.revisar(est);
  }

  /* --- arranque --- */
  const dejar = S.observarSala(codigo, {
    alCambiar: est => {
      if (!contexto.vigente()) return;
      ultimo = est;
      if (est.meta.state !== "lobby") { if (!redirigido) { redirigido = true; ir(est.meta.game === CARDS ? "fiesta-cards" : "partida", { codigo }, { reemplazar: true }); } return; } // la partida empezó (o ya estaba en curso)
      pintarJugadores(est); pintarModo(est); pintarAcciones(est); revisar(est); cargarInfo(est);
    },
    alSalir: motivo => {
      if (!contexto.vigente()) return;
      olvidarSala(); S.detenerPresencia();
      ir("pronto", motivo === "expulsado"
        ? { titulo: "Saliste de la sala", texto: "El anfitrión te sacó de la sala o la sala está llena.", sinChip: true }
        : { titulo: "La sala se cerró", texto: "Ya no hay nadie en esa sala o no se puede abrir.", sinChip: true });
    }
  });
  const limpieza = setInterval(() => { if (contexto.vigente() && ultimo?.meta.state === "lobby") revisar(ultimo); }, 60000);
  contexto.alSalir(() => { dejar(); relevo.detener(); clearTimeout(avisoT); clearInterval(limpieza); });
  Promise.all([cargarModos(), cargarAjustes()]).then(([m, a]) => { modos = m.filter(j => j.modalidades.includes("online")); ajustes = a; }).catch(e => { errorModos = "No se pudo cargar la lista de modos."; console.error(e); })
    .finally(() => { if (contexto.vigente() && ultimo && ultimo.meta.state === "lobby") { pintarModo(ultimo); pintarAcciones(ultimo); cargarInfo(ultimo); } });
}
