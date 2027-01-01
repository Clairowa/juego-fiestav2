import { variantes, selectorVariantes } from "./variantes.js?v=20.4.0";
import { resumenNoche } from "./noche.js?v=20.4.0";
import { expresion, figure, ganadores, gestoMesa, modes } from "./figuras.js?v=20.4.0";
import { podioVivo, ultimoPuesto } from "./podio.js?v=20.4.0";
import { recuerdos, podio } from "./resumen.js?v=20.4.0";
import { cargarEventos } from "./dinamica.js?v=20.4.0";
import { prepararEventos } from "./eventos-mesa.js?v=20.4.0";
import { insignia, cartelEvento } from "./insignias.js?v=20.4.0";
import { desenlace, efectosMesa, mostrarTiempo, sonidoMesa } from "./mesa-efectos.js?v=20.4.0";
import { cicloPartida, alarma } from "./ciclo.js?v=20.4.0";
import { retrato, marcador, celebrar, actualizarTablero } from "./marcador.js?v=20.4.0";
import { el, conSvg } from "./dom.js?v=20.4.0";
import { svg } from "./characters.js?v=20.4.0";
import { ir, regresar } from "./navigation.js?v=20.4.0";
import { crear, mover, pantalla, cartasMostradas } from "./mesa.js?v=20.4.0";
import { cargarMisiones, mazoPartida, registrarOrden } from "./content-manager.js?v=20.4.0";
import { guiaMesa, continuarPrivado, relevo, paraPublico } from "./guia-mesa.js?v=20.4.0";
import { ambientarMesa, decorarEscena } from "./escena.js?v=20.4.0";
import { avisoAdultos, confirmarGrupo, opciones, resumenMazo, selectorAjustes } from "./ajustes-partida.js?v=20.4.0";

function boton(label, fn, clase = "play") {
  const b = el("button", { class: "btn " + clase, type: "button" }, label);
  b.onclick = fn;
  return b;
}
// El texto secreto solo existe en pantalla durante la pulsación.
function rolSecreto(v, avanzar) {
  const tarjeta = el("button", { type:"button", class:"btn rol-secreto" });
  const continuar = boton(v.buttons[0], avanzar);
  continuar.disabled = true;
  const titulo = el("strong"), detalle = el("span");
  tarjeta.append(titulo, detalle);
  function ocultar() {
    titulo.textContent = "?";
    detalle.textContent = "Mantén pulsado para ver tu rol";
    tarjeta.classList.remove("visible");
  }
  function mostrar() {
    titulo.textContent = v.title;
    detalle.textContent = v.note;
    tarjeta.classList.add("visible");
    continuar.disabled = false;
  }
  tarjeta.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    tarjeta.setPointerCapture(e.pointerId);
    mostrar();
  };
  tarjeta.oncontextmenu = e => e.preventDefault();
  tarjeta.onkeydown = e => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) mostrar();
    }
  };
  tarjeta.onkeyup = tarjeta.onblur = tarjeta.onlostpointercapture =
    tarjeta.onpointercancel = tarjeta.onpointerup = ocultar;
  ocultar();
  return { tarjeta, continuar, ocultar };
}

export function interfaz(
  app,
  modo,
  contexto,
  local,
  enviar,
  salir,
  personajes,
  ahora = Date.now,
  juego,
  nombres = [],
  sala = "",
) {
  const inicioLocal = Date.now();
  const box = el("section", {
    class: "tarjeta ancho mesa",
    style: "--mesa:" + modo.color,
  });
  box.classList.add("mesa-fiesta");
  app.replaceChildren(box);
  const reloj = alarma(ahora);
  let aceptaAdultos = false;
  let dibujo, actualizarChat, ajustarReloj, quitarGesto;
  let actual,
    abierto = false;
  const esconder = () => {
    if (document.hidden && actual?.privado && actual.actor) {
      // Conservar lo escrito solo en memoria al atender una llamada.
      const campo = box.querySelector("input");
      if (campo) actual.borrador = campo.value;
      abierto = false;
      render(actual);
    }
  };
  document.addEventListener("visibilitychange", esconder);
  contexto.alSalir(() => {
    reloj.parar();
    quitarGesto?.();
    document.removeEventListener("visibilitychange", esconder);
  });
  function render(v, apertura = false) {
    if (!contexto.vigente()) return;
    if (v.adultos && !aceptaAdultos) {
      box.replaceChildren(el("h1",{},modo.nombre+" +18"),avisoAdultos(modo.id),
        boton("Tengo 18 años o más y acepto",()=>{ aceptaAdultos=true; render(v); }),
        boton(v.anfitrion?"Volver a la sala":"Salir de la sala",()=>salir(false),"sec"));
      return;
    }
    window.fiestaSound?.esperar?.(!v.fin && (local
      ? ["listo", "prepara", "debate"].includes(v.fase)
      : !v.actor && (!v.chat || !!v.chat.mio)));
    if (dibujo && actual?.fase === "dibujar" && v.fase === "dibujar" && actual.turn === v.turn &&
        actual.chat?.inicio === v.chat?.inicio && !(document.hidden && v.actor)) {
      if (v.clock !== actual.clock) ajustarReloj?.(v.clock);
      if (v.chat?.aciertos.length) box.querySelector(".mesa-acciones .btn")?.remove();
      actualizarChat?.(v);
      actual=v;
      dibujo.actualizar(v);
      return;
    }
    dibujo = actualizarChat = ajustarReloj = null;
    quitarGesto?.();
    reloj.parar();
    if (
      actual?.rev !== v.rev ||
      actual?.fase !== v.fase ||
      actual?.turn !== v.turn
    ) {
      abierto = !document.hidden && (!!v.clock || (abierto && continuarPrivado(actual,v)));
      window.scrollTo(0, 0);
      const sonido = sonidoMesa(actual,v);
      if (sonido) window.fiestaSound?.play(sonido);
    }
    const antes = actual;
    const estreno = v.fin && !actual?.fin;
    actual = v;
    const volver = boton(
      v.fin ? (local ? "Jugar otra vez" : v.anfitrion ? "Volver a la sala" : "Volver al menú") : "Salir de la partida",
      () => {
        if (
          v.fin ||
          confirm(
            local
              ? "¿Terminar esta partida?"
              : "¿Salir de la partida? Si eres anfitrión, todos volverán a la sala.",
          )
        )
          salir(v.fin);
      },
      "sec",
    );
    const face = v.turn === null ? null : local ? personajes?.[v.turn] : personajes?.[v.name];
    const top = el(
      "div",
      { class: "barra-turno" },
      el("strong", {}, modo.nombre),
      el(
        "span",
        { class: "chip suave" },
        v.fin ? "Final" : v.actor && !local ? "Tu turno" : v.name,
      ),
    );
    const gesto = gestoMesa(modo.id, v);
    const cambioTurno = antes?.fase !== v.fase || antes.turn !== v.turn;
    const nuevaCarta = v.fase === "actuar" && antes?.rev !== v.rev;
    const cambiaGesto = antes && gesto !== gestoMesa(modo.id, antes);
    box.classList.toggle("entrada-mesa", cambioTurno || nuevaCarta);
    if (cambioTurno || nuevaCarta || cambiaGesto) top.classList.add("relevo-avatar");
    top.dataset.gesto = modes[gesto]?.[0] || "normal";
    if ((face || v.fase === "bomba") && !v.fin)
      top.lastChild.prepend(
        retrato(face,v.name,gesto,"turn-avatar"),
      );
    if (!v.fin) {
      volver.setAttribute("aria-label", volver.textContent);
      volver.title = volver.textContent;
      volver.textContent = "←";
      volver.className = "salir-mesa";
      top.prepend(volver);
    }
    box.dataset.fase = v.fase;
    box.dataset.juego = modo.id;
    const previo=antes?.fase===v.fase && ["bomba","actuar","describe"].includes(v.fase)
      ? box.querySelector(".marcador") : null;
    const aviso = el("small", { role: "status" });
    const campo =
      v.campo &&
      el("input", {
        maxlength: 80,
        placeholder: v.campo,
        "aria-label": v.campo,
        autocomplete: "off",
      });
    const acciones = el("div", { class: "mesa-acciones" });
    let ocupado = false;
    const pulsar = async (a) => {
      if (ocupado || actual !== v) return;
      if (!a && campo && v.fase !== "escribe" && !campo.value.trim()) {
        if (guia) aviso.textContent = v.buttons[1] ? "Escribe algo o toca «"+v.buttons[1]+"»." : "Escribe una respuesta para seguir.";
        campo.focus();
        return;
      }
      ocupado = true;
      try {
        const err = await enviar(v.rev, a, campo?.value || "");
        if (err) aviso.textContent = err;
      } catch {
        aviso.textContent = "No se pudo enviar. Intenta otra vez.";
      } finally {
        ocupado = false;
      }
    };
    box.replaceChildren(top);
    const guia = guiaMesa(modo.id,v,modo.guia);
    if (guia) box.append(guia);
    const opcionesInicio = variantes(modo.id, v);
    if (opcionesInicio) {
      selectorVariantes(box, modo, v, opcionesInicio, pulsar);
      box.append(aviso);
      return;
    }
    if (modo.id === "el-impostor" && v.fase === "rol" && v.actor) {
      const rol = rolSecreto(v, () => pulsar(0));
      window.addEventListener("blur", rol.ocultar);
      quitarGesto = () => window.removeEventListener("blur", rol.ocultar);
      box.append(el("h1", {}, local ? "Pásale el celular a " + v.name : "Solo para ti"),
        rol.tarjeta, el("p", {}, "Al soltar, tu rol se oculta."),
        el("div", {class:"fila-grupo"}, ...nombres.map((nombre,i) =>
          el("span", {"aria-current":i===v.turn?"step":null, class:i<v.turn?"listo":""},
            conSvg("span", {}, svg(personajes[i], nombre)), nombre))),
        rol.continuar, aviso);
      return;
    }
    if (v.privado && v.actor && !abierto) {
      box.append(
        el("h1", {}, local ? "Pásale el celular a " + v.name : "Solo para ti"),
      );
      if (face)
        box.append(
          el("div", {class:"retrato-turno vivo"},
            conSvg("div", {class:cambioTurno ? "wave" : ""}, figure(face, gesto))),
        );
      box.append(
        el("p", {}, (guia && relevo(v.fase,modo.id)) || "Que nadie más mire la pantalla."),
        boton("Ver en privado", () => {
          abierto = true;
          render(v, true);
        }),
      );
      return;
    }
    const lectura = guia ? paraPublico(v) : v;
    const tarjeta = el(
      "section",
      { class: "mesa-carta" },
      el("h1", {}, lectura.title),
    );
    const resultado = desenlace(v);
    if (resultado) tarjeta.dataset.resultado = resultado;
    if (v.fase === "preguntar") {
      const figura = el("div", {class:"personaje-incognito vivo"},
        conSvg("div", {class:cambioTurno ? "sus" : ""}, figure(face, gesto)));
      const identidad = tarjeta.querySelector("h1");
      if (v.actor && !local) identidad.textContent = "???";
      identidad.after(figura);
    }
    if (apertura) {
      tarjeta.classList.add("abrir-privada");
    }
    if (v.protagonista && v.actor) {
      const personaje = personajes?.[local ? v.sobre : v.protagonista];
      const quien = el("div", {class:"protagonista"}, el("strong", {}, "Sobre " + v.protagonista));
      if (personaje) quien.prepend(conSvg("div", {}, svg(expresion(personaje,1),v.protagonista)));
      box.append(quien);
      acciones.classList.add("predicciones");
    }
    const mejores=v.fin?(v.panel?.ganadores ?? ganadores(v.panel,v.turn)):[];
    if(mejores.length) {
      const participante=i=>{
        const name=v.panel.nombres[i];
        return {name,personaje:personajes?.[local?i:name]};
      };
      const ultimo=ultimoPuesto(v.panel);
      tarjeta.prepend(podioVivo(mejores.map(participante),ultimo<0?null:participante(ultimo)));
    }
    if (!v.escena && !mejores.length && modo.ilustracion && !["listo","pista","revela","autoria","identidad","cuadro"].includes(v.fase) && (!v.privado || !v.actor) && !v.clock)
      tarjeta.prepend(
        conSvg(
          "div",
          {
            class:
              "mesa-arte" +
              (v.fase === "bomba" ? " mecha" : ""),
          },
          modo.ilustracion,
        ),
      );
    if (v.fin) {
      tarjeta.classList.add("gran-final");
      tarjeta.prepend(el("small", {}, "FIN DE PARTIDA"));
      if (estreno && antes?.fase !== "bomba" && !document.hidden)
        box.append(resultado === "empate" ? celebrar(16, 25) : celebrar());
    }
    if(v.fase==="bomba") {
      if (v.letra) {
        const texto = tarjeta.querySelector(".mecha text");
        if (texto) texto.textContent = v.letra;
      }

      const pase = el("div",{class:"pase-actual"},
        el("div",{}, el("small",{},"LE TOCA A"), el("strong",{},v.name)),
        el("span",{},v.sigue));
      pase.prepend(top.querySelector(".turn-avatar"));
      top.lastChild.textContent = "Ronda " + v.ronda;
      tarjeta.append(pase);
    }
    if (v.prohibidas)
      tarjeta.append(
        el(
          "div",
          { class: "vetos" },
          el("strong", {}, "NO DIGAS"),
          ...v.prohibidas.map((t,i) => el("span", {style:"--i:"+i}, t)),
        ),
      );
    if (v.fase === "actuar" && v.actor) {
      // Reservar el mismo espacio en cada pase mantiene los botones bajo el dedo.
      const racha = v.efecto?.racha || 0;
      const pase = !racha && antes?.fase === "actuar" && antes.turn === v.turn && nuevaCarta;
      if (pase || racha) tarjeta.dataset.gesto = pase ? "pase" : "acierto";
      const texto = racha > 1 ? "¡"+racha+" seguidas!" : racha ? "¡Acierto! +1" : pase ? "Pase" : "¡A actuar!";
      tarjeta.append(el("strong",{class:"racha-express",role:"status"},texto));
    } else if (v.protagonista && v.note) {
      const [pregunta, ...ayuda] = v.note.split("\n");
      tarjeta.append(el("p", {}, pregunta));
      if (ayuda.length) tarjeta.append(el("small", {}, ayuda.join(" ")));
    } else if (lectura.note) tarjeta.append(el("p", {}, lectura.note));
    if (v.evento) cargarEventos().then(datos => {
      const e = datos[v.evento];
      if (!contexto.vigente() || !tarjeta.isConnected) return;
      if (!e) {
        if (v.fase === "rescate") tarjeta.append(el("p",{}, "Di tres colores en cinco segundos."));
        return;
      }
      const cartel = cartelEvento(v.evento,e,v.nivelEvento);
      if (modo.id==="charadas" && antes?.fase==="actuar")
        cartel.querySelector("small").textContent = "TURNO DE "+antes.name;
      tarjeta.append(cartel);
    });
    if (v.dinamica) {
      const { titulo, grupo, indice } = v.dinamica;
      cargarMisiones().then(datos => {
        if (!contexto.vigente() || !tarjeta.isConnected) return;
        const lista = grupo === "grupo" ? datos.grupo : datos[modo.id]?.[grupo];
        if (!lista?.length) return;
        tarjeta.append(el("aside", { class: "reto-equipo" },
          insignia(grupo === "explosion" ? "¡Boom!" : "Reto de equipo"),
          el("strong", {}, titulo), el("p", {}, lista[indice % lista.length])));
      }).catch(() => {}); // Un extra opcional nunca bloquea el turno.
    }
    if (v.clock) {
      ajustarReloj = mostrarTiempo(tarjeta, v, reloj, ahora);
      top.querySelector("strong").replaceWith(tarjeta.querySelector(".tiempo-turno"));
    }
    box.append(tarjeta);
    if (v.trazos || v.galeria) dibujo=juego.lienzo(tarjeta,v,enviar);
    if (v.chat) actualizarChat = juego.chatDibujo(box, v, enviar);
    if (v.reparto?.length) box.append(el("ol", {class:"premios-dibujo"},
      ...v.reparto.map(({nombre,puntos}, i) => el("li", {}, el("b", {}, (i+1)+"º"),
        el("strong",{},nombre), el("span",{},"+"+puntos)))));
    const tablero = v.panel && (previo ? actualizarTablero(previo,v) : marcador(v, personajes, local));
    if (tablero && v.fase !== "bomba" && !v.clock) box.append(tablero);
    if (campo) {
      campo.value = v.borrador || "";
      campo.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing && v.fase !== "publica") pulsar(0);
      };
      box.append(campo);
    }
    if (!v.actor && !v.fin && v.turn !== null && v.fase !== "dibujar" && !(guia && ["girar","suerte"].includes(v.fase))) {
      const mensaje = guia && ({
        declarar:"está leyendo su rol", acusar:"está revisando las pistas", detectar:"está revisando las pistas",
        elegir:"está leyendo en secreto", lanzar:"decide si lanza la moneda",
        autor:"está buscando al autor", fichas:"está eligiendo su apuesta", mentir:"está mirando su dado",
        cantidad:"está preparando su jugada", veintiuno:"está jugando contra la banca"
      })[v.fase];
      if (mensaje || lectura === v) box.append(el("p", {}, mensaje ? v.name+" "+mensaje+"…" : "Esperando a " + v.name + "…"));
    }
    v.buttons?.forEach((label,a)=>{
      if (!label) return;
      if (v.fase === "dibujar") {
        if (a === 3) return;
        if (a === 2) {
          const deshacer = el("button", {type:"button", "aria-label":label, title:label}, "↶");
          deshacer.onclick = () => dibujo.accion(a);
          tarjeta.querySelector(".paleta").append(deshacer);
          return;
        }
      }
      const b = boton(label,()=>dibujo?.accion ? dibujo.accion(a) : pulsar(a),a ? "sec" : "play");
      if (v.escena?.personas && a<v.buttons.length-1) {
        b.className="btn sec elegir-persona";
        b.prepend(retrato(personajes?.[local?a:label],label,"sus"));
      }
      if (v.protagonista && a < v.buttons.length - 1) {
        b.prepend(el("strong", {"aria-hidden":"true"}, String.fromCharCode(65+a)));
      }
      if (v.prohibidas) {
        const accion = a - (v.campo ? 1 : 0);
        if (accion === 0) b.classList.add("acertar");
        if (accion === 1) b.classList.add("anular");
      }
      if (v.fase === "actuar") {
        if (a === 1) b.prepend(el("span", {"aria-hidden":"true"}, "← "));
        else b.append(el("span", {"aria-hidden":"true"}, " →"));
      }
      // El orden visual y de teclado sigue el sentido del gesto.
      if (v.fase === "actuar" && a === 1) acciones.prepend(b);
      else acciones.append(b);
    });
    if(v.actor && v.fase==="actuar") quitarGesto=juego.gestos(tarjeta,pulsar);
    ambientarMesa(modo,tarjeta,acciones,v,personajes,local);
    if (v.escena) decorarEscena(tarjeta,acciones,v,personajes,local);
    box.append(acciones, aviso);
    if (tablero && (v.fase === "bomba" || v.clock)) {
      if((v.panel.nombres.length>5 || ["actuar","bomba"].includes(v.fase)) && !v.panel.equipos) {
        const sencillo=v.panel.tipo==="vidas"?v.name+" · "+v.panel.valores[v.turn]+(v.panel.valores[v.turn]===1?" vida":" vidas"):
          "Lidera "+v.panel.nombres[v.panel.valores.indexOf(Math.max(...v.panel.valores))];
        const resumen=v.panel.tipo!=="vidas" && v.panel.valores.filter(x=>x===Math.max(...v.panel.valores)).length>1?"Empate":sencillo;
        box.append(el("details",{class:"tabla-compacta"},el("summary",{},resumen+" · Ver marcador"),tablero));
      } else if (v.prohibidas) top.after(tablero);
      else box.append(tablero);
    }
    if(v.fin) {
      if(v.momentos?.length) box.append(el("section",{class:"momento"},el("strong",{},"Momentos de la partida"),
        ...v.momentos.map(t=>el("span",{},t))));
      const ganan = v.panel?.ganadores ?? mejores;
      const participantes=v.panel?.nombres || v.participantes;
      if(participantes) box.append(resumenNoche({
        sala, id:v.inicioPartida ?? inicioLocal, juego:modo.id,
        grupo:participantes.map((nombre,i)=>({nombre,personaje:personajes?.[local?i:nombre],gano:ganan.includes(i)}))
      }));
      const filas=v.momentos || podio(v.panel);
      box.append(recuerdos(modo.nombre,v.title,filas.length?filas:[participantes?.length+" participantes"],
        participantes?.map((name,i)=>({name,personaje:personajes?.[local?i:name]}))));
    }
    if (v.fin && local) box.append(boton("Cambiar juego",()=>ir("catalogo",{modalidad:"local",origen:"menu"}),"sec"));
    if (v.fin && local)
      box.append(boton("Volver al menú", () => ir("menu"), "sec"));
    if (v.fin) box.append(volver);
    efectosMesa(box, tarjeta, antes, v, retraso=>{
      reloj.hasta(ahora()+retraso,()=>window.fiestaSound?.play("alarma"));
    });
  }
  return render;
}
export async function localMesa(
  app,
  modo,
  grupo,
  items,
  ajustes,
  contexto,
  seleccion,
) {
  const j = (await import("../" + modo.modulo + "?v=20.4.0")).default;
  if (!contexto.vigente()) return;
  const partidas = cicloPartida(contexto);
  const panel={};
  let config = opciones();
  const salir = () =>
    regresar(
      seleccion ? "local-jugadores" : "catalogo",
      seleccion || { modalidad: "local" },
    );

  function preparar() {
    partidas.cerrar();
    const caja = el(
      "section",
      { class: "tarjeta mesa preparacion" },
      boton("← Volver", salir, "sec"),
      el("h1", {}, modo.nombre),
      el("p", {}, modo.guia.objetivo),
      el(
        "strong",
        {},
        modo.guia.jugadores + " jugadores · " + modo.guia.tiempo,
      ),
    );
    app.replaceChildren(caja);
    const mazo = mazoPartida(items, { ...config, jugadores: grupo.length, modalidad: "local" });
    if (!modo.sinMazo) caja.append(
      selectorAjustes(ajustes, config, true, (o) => {
        config = o;
        preparar();
      }, ["palabra-prohibida", "bomba-de-palabras", "paranoia"].includes(modo.id) ? modo.id : null,panel),
    );
    if (modo.id === "palabra-prohibida") caja.append(resumenMazo(mazo.length));
    if (mazo.length || modo.sinMazo) caja.append(el("div",{class:"pie-inicio"},boton("Empezar", () => iniciar(mazo))));
  }
  async function iniciar(mazo) {
    if (!await confirmarGrupo(config,contexto) || !contexto.vigente()) return;
    const ciclo = partidas.iniciar();
    const timer = alarma(Date.now);
    ciclo.alSalir(timer.parar);
    const eventos = await prepararEventos(modo);
    if (!ciclo.vigente()) return;
    let s = crear(
      modo,
      grupo.map((p) => p.nombre),
      mazo,
      false,
      { ...config, eventos },
    );
    const ver = interfaz(
      app,
      modo,
      ciclo,
      true,
      paso,
      (fin) => {
        partidas.cerrar();
        if (fin) preparar();
        else ir("menu");
      },
      grupo.map((j) => j.personaje), Date.now, j, s.names,
    );
    function paso(rev, a, t) {
      if (!ciclo.vigente()) return;
      const next = mover(j, s, s.i, rev, a, t);
      if (!next || typeof next === "string") return next;
      if (s.end !== next.end) {
        if (next.end) timer.hasta(next.end, () => paso(s.rev, -1));
        else timer.parar();
      }
      registrarOrden(cartasMostradas(j,s,next));
      s = next;
      ver(pantalla(j, s));
    }
    ver(pantalla(j, s));
  }
  preparar();
}
