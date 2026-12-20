import { recordarVistas } from "./content-manager.js?v=19.3.0";
import { resumenNoche, cifrasClasicas } from "./noche.js?v=19.3.0";
import { figure } from "./figuras.js?v=19.3.0";
import { podioVivo } from "./podio.js?v=19.3.0";
import { compartir } from "./resumen.js?v=19.3.0";
import { rarezas } from "./sorteo.js?v=19.3.0";
import { consultar } from "./consulta.js?v=19.3.0";
import { insignia, cartelEvento } from "./insignias.js?v=19.3.0";
import { abrirShot, resultadoShot } from "./shot.js?v=19.3.0";
import { celebrar, retrato } from "./marcador.js?v=19.3.0";
import {crearMisiones} from "./misiones.js?v=19.3.0";
import { premios, sorpresa, cargarEventos } from "./dinamica.js?v=19.3.0";
import { el, conSvg } from "./dom.js?v=19.3.0";
import { ir, alSalir } from "./navigation.js?v=19.3.0";
import { barraSocial } from "./social.js?v=19.3.0";
import * as E from "./game-engine.js?v=19.3.0";

// Decorativo: el nombre ya aparece escrito al lado, así que el lector de pantalla no lo repite.
const avatar = (j,gesto=-1) => retrato(j.personaje,j.name,gesto,"mini-av");
// Conserva el botón y su foco. Solo se sustituye el retrato que cambió.
function marcarPersona(boton, jugador, marcada, gesto) {
  if (boton.getAttribute("aria-pressed") === String(marcada)) return;
  boton.setAttribute("aria-pressed", String(marcada));
  boton.firstElementChild.replaceWith(avatar(jugador, marcada ? gesto : -1));
}
/* ---------- Pantalla común: votar, resultados y final ---------- */
export function montar({ app, transporte, juego, modo, acciones, contexto = { vigente: () => true, alSalir } }) {
  let catalogoEventos;
  cargarEventos().then(datos => { catalogoEventos = datos; });
  const turnos = juego.tipoRespuesta === "turno";
  const online = transporte.modalidad === "online", confesion = juego.tipoRespuesta === "confesion", eleccion = juego.tipoRespuesta === "eleccion";
  const caja = el("section", { style:"--mesa:"+modo.color, class: "tarjeta ancho partida" + (eleccion ? " ab-partida" : "") });
  caja.dataset.juego = modo.id;
  const social = barraSocial({juego:modo.id, contexto, canal:acciones.canal});
  const recordar = recordarVistas();
  const misiones=crearMisiones({canal:acciones.misiones,contexto,turnos});
  app.append(misiones.zona,caja, social.barra);
  let finDefensa, segundoAnterior, animacionReloj;
  let votosAB = Object.create(null);
  let foto = null, seleccion = [], respuestaBinaria = null, faseVista = null, qVista = -1, aviso = "", confirmandoFin = false, cuenta = null, cuentaT = null, pararReloj = null, barra = null, segundosTxt = null, avisoT = null, finT = null, ocupado = false, cerrado = false;
  const nombres = ids => E.listaNombres(ids, foto.jugadores);
  const decir = t => { if (cerrado) return; aviso = t; pintar(); clearTimeout(avisoT); avisoT = setTimeout(() => { aviso = ""; pintar(); }, 3000); };

  const cabecera = f => el("div", { class: "barra-turno" }, el("span", { class: "chip suave" }, E.rondaActual(f.q, f.total, turnos ? (f.grupo || f.jugadores.length) : 1)), el("span", { class: "chip pronto" }, modo.nombre));
  const botonAccion = (texto, clase, fn) => {
    const b = el("button", { type: "button", class: "btn " + clase }, texto);
    b.addEventListener("click", async () => {
      if (cerrado || ocupado || b.getAttribute("aria-disabled") === "true" || b.disabled) return;
      ocupado = true; b.setAttribute("aria-disabled", "true");
      try { await fn(); }
      catch (e) { console.error(e); if (!cerrado) decir("No se pudo completar la acción."); }
      finally { ocupado = false; b.removeAttribute("aria-disabled"); }
    });
    return b;
  };
  const revelador = !turnos && online ? E.crearRevelador(q => transporte.revelar(q)) : null;
  const revisarReveal = () => revelador?.revisar(foto);
  function actualizarReloj(ms) {
    const segundo = Math.ceil(ms/1000);
    if (segundo !== segundoAnterior && segundo > 0 && segundo <= 3) window.fiestaSound?.play("reloj");
    segundoAnterior = segundo;
    if (barra && !animacionReloj) barra.style.width = `${Math.max(0, Math.min(100, ms / (juego.segundos * 1000) * 100))}%`;
    if (segundosTxt) segundosTxt.textContent = String(Math.ceil(Math.max(0, ms) / 1000));
  }
  function relojPregunta(f, etiqueta) {
    barra = el("i");
    segundosTxt = el("span", {}, "");
    const ms = Math.max(0, f.finaliza - f.ahora());
    actualizarReloj(ms);
    if (ms && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      barra.style.transformOrigin = "left";
      animacionReloj = barra.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: ms, fill: "forwards" });
    }
    return el("div", { class: "reloj", role: "timer", "aria-label": etiqueta },
      el("div", { class: "reloj-barra" }, barra), segundosTxt);
  }
  function arrancarReloj(f) {
    if (pararReloj) pararReloj();
    pararReloj = E.crearReloj({ finaliza: f.finaliza, ahora: f.ahora,
      alTick: actualizarReloj,
      alTerminar: () => { if (eleccion) pintar(); revisarReveal(); } });
  }

  function frase(texto) {
    const inicio = texto.match(/^Yo nunca nunca\b/i);
    const titulo = el("h1", { class: "pregunta-texto" });
    if (inicio) titulo.append(el("span", {class:"inicio-frase"}, inicio[0] + "…"), texto.slice(inicio[0].length));
    else titulo.textContent = texto;
    return titulo;
  }

  function marcarOpcion(grupo, elegido, valor, confirmar) {
    respuestaBinaria = valor;
    for (const opcion of grupo.children) opcion.setAttribute("aria-pressed", String(opcion === elegido));
    confirmar.disabled = false;
  }

  function pintarConfesion(f) {
    const partes = [cabecera(f)];
    if (online) partes.push(relojPregunta(f, "Tiempo para responder"));
    partes.push(frase(f.item.text));
    if (online) {
      if (f.respuestas[f.yo] !== undefined) {
        const enLinea = f.jugadores.filter(j => j.online);
        partes.push(el("p", { class: "estado ok", role: "status" }, "Respuesta enviada. Han respondido " + enLinea.filter(j => f.respuestas[j.id] !== undefined).length + " de " + enLinea.length + "."));
      } else {
        partes.push(el("p", {}, "Responde con sinceridad, o deja pasar la ronda."));
        const opciones = el("div", { class: "ajustes-opciones", role: "group", "aria-label": "Tu respuesta" });
        for (const [valor, texto] of [[true, "🙋 Sí lo hice"], [false, "✋ Nunca lo hice"]]) {
          const b = el("button", { type: "button", class: "btn sec", "aria-pressed": String(respuestaBinaria === valor) }, texto);
          b.addEventListener("click", () => marcarOpcion(opciones, b, valor, confirmar));
          opciones.append(b);
        }
        const confirmar = botonAccion("Confirmar respuesta", "play", () => {
          if (!juego.validar(respuestaBinaria, f)) return;
          return transporte.responder(respuestaBinaria, f.q);
        });
        confirmar.disabled = respuestaBinaria === null;
        partes.push(opciones, confirmar);
      }
    } else {
      partes.push(el("p", {}, "Entre todos, marca a quienes SÍ lo hicieron. Si nadie lo hizo, no marques a nadie."));
      const rejilla = el("div", { class: "objetivos", role: "group", "aria-label": "Personas que sí lo hicieron" });
      const cuentaSi=el("p",{"aria-live":"polite"},seleccion.length+" de "+f.jugadores.length+" personas");
      for (const j of f.jugadores) {
        const b = el("button", { type: "button", class: "objetivo", "aria-pressed": String(seleccion.includes(j.id)) }, avatar(j, seleccion.includes(j.id) ? 2 : -1), el("strong", {}, j.name));
        b.addEventListener("click", () => { seleccion = seleccion.includes(j.id) ? seleccion.filter(id => id !== j.id) : [...seleccion,j.id];
          marcarPersona(b, j, seleccion.includes(j.id), 2);
          cuentaSi.textContent=seleccion.length+" de "+f.jugadores.length+" personas"; });
        rejilla.append(b);
      }
      partes.push(rejilla, cuentaSi, botonAccion("Confirmar resultado", "play", () => {
        if (juego.validar(seleccion, f)) return transporte.responder([...seleccion], f.q);
      }));
    }
    return partes;
  }

  // No reconstruir la partida entre los dos toques de confirmación.
  function botonTerminar() {
    const normal = "Terminar partida";
    const confirmar = "¿Seguro? Toca otra vez para terminar";
    const boton = el("button", { type: "button", class: "btn sec" }, confirmandoFin ? confirmar : normal);
    boton.addEventListener("click", () => {
      clearTimeout(finT);
      if (confirmandoFin) {
        confirmandoFin = false;
        boton.textContent = normal;
        return acciones.terminar();
      }
      confirmandoFin = true;
      boton.textContent = confirmar;
      finT = setTimeout(() => {
        confirmandoFin = false;
        if (boton.isConnected) boton.textContent = normal;
        else pintar();
      }, 4000);
    });
    return boton;
  }

  function resumenConfesion(r) {
    return el("div", { class: "confesion-resumen" },
      ...[["Sí lo hice",r.si], ["Nunca lo hice",r.no], ["Sin respuesta",r.sinRespuesta]].map(([nombre,total]) =>
        el("div", { class: "confesion-dato" }, el("strong", {}, String(total)), el("span", {}, nombre))));
  }
  function pintarResultadoConfesion(f) {
    const r = juego.resumir(f.respuestas, f.jugadores);
    // Solo totales. Las marcas se agrupan por respuesta, nunca por asiento.
    const titulo = !r.total ? "Nadie respondió" : !r.sinRespuesta && !r.no ? "¡Todos lo hicieron!"
      : !r.sinRespuesta && !r.si ? "¡Nadie lo hizo!" : r.si === r.no ? "¡Mitad y mitad!"
      : r.si + " de " + r.total + (r.si === 1 ? " lo hizo" : " lo hicieron");
    const marcas = el("div", {class:"marcas-grupo", "aria-hidden":"true"});
    for (const [n, tipo] of [[r.si,"si"], [r.no,"no"], [r.sinRespuesta,"sin-voto"]]) {
      for (let i=0; i<n; i++) marcas.append(el("i", {class:tipo, style:"--i:"+marcas.childElementCount}));
    }
    const partes = [cabecera(f), frase(f.item.text),
      el("p",{class:"confesion-total",role:"status"},titulo), marcas, resumenConfesion(r)];
    if (f.esAnfitrion) {
      partes.push(botonAccion(f.q+1 >= f.total ? "Ver resultados finales" : "Siguiente frase", "play", () => transporte.siguiente(f.q)));
      partes.push(botonTerminar());
    }
    else partes.push(el("p", { class: "espera" }, "Esperando al anfitrión…"));
    return partes;
  }
  let tarjetaFinal;
  function fiestaFinal(f, titulo, cifras, grupo = f.jugadores, podio=[]) {
    const datos=cifras.map(([n,label])=>label+" · "+n);
    tarjetaFinal=compartir(modo.nombre,titulo,podio.length?podio:datos);
    const banner = el("header", {class:"cierre"},
      el("small", {}, modo.nombre),
      el("h1", {}, titulo),
      grupo.length<=5 ? podioVivo(grupo) : el("div",{class:"equipo"},...grupo.map(j=>avatar(j,1))),
      el("div", {class:"cifras"}, ...cifras.map(([n, label]) =>
        el("div", {}, el("strong",{},String(n)), el("span",{},label)))));
    if (!faseCelebrada && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      faseCelebrada = true;
      banner.append(celebrar(34, 70));
    }
    return banner;
  }
  let faseCelebrada;
  function pintarFinalConfesion(f) {
    const rondas = juego.final(f.historial, f.jugadores);
    const coincidencias = rondas.filter(r => r.total >= 2 && (!r.no || !r.si) && !r.sinRespuesta).length;
    const partes = [fiestaFinal(f,"¡Así somos!",[[rondas.length,"Frases"],[coincidencias,"Unánimes"],[rondas.reduce((n,r)=>n+r.si,0),"Sí lo hice"]]),
      el("details", {}, el("summary", {}, "Resumen del grupo"),
      el("ul", { class: "resumen-rondas" }, ...rondas.map(r => el("li", {}, el("strong", {}, r.item.text), el("p", {}, r.si+" sí · "+r.no+" nunca · "+r.sinRespuesta+" sin respuesta")))))];
    if (f.esAnfitrion) partes.push(botonAccion("Jugar otra vez", "play", () => acciones.otraVez()));
    else partes.push(el("p", {class:"espera"}, "Esperando al anfitrión…"));
    const m = el("button", { type:"button", class:"btn sec" }, "Volver al menú"); m.addEventListener("click", () => acciones.salirMenu()); partes.push(m);
    return partes;
  }

  /* A o B: pantallas propias, sin alterar las de los juegos anteriores. */
  const letrasAB = ["A", "B"];
  const claseAB = letra => "ab-" + letra.toLowerCase();
  function tarjetaAB(item, letra, interactiva = false, marcada = false, alElegir) {
    const texto = item.opciones[letrasAB.indexOf(letra)];
    const b = el(interactiva ? "button" : "div", {
      class: "ab-carta " + claseAB(letra),
      ...(interactiva ? { type:"button", "aria-pressed":String(marcada), "aria-label":letra + ": " + texto } : {})
    }, el("span", { class:"ab-letra", "aria-hidden":"true" }, letra), el("strong", {}, texto));
    if (interactiva) b.addEventListener("click", alElegir);
    return b;
  }

  function pintarPreguntaAB(f) {
    const partes = [cabecera(f)];
    if (online) partes.push(relojPregunta(f, "Tiempo para votar"));
    partes.push(el("h1", { class:"pregunta-texto" }, f.item.text));
    if (online) {
      const yaVoto = f.respuestas[f.yo] !== undefined;
      const disponible = !yaVoto && f.ahora() < f.finaliza;
      partes.push(el("p", {}, yaVoto ? "Elegiste " + f.respuestas[f.yo] + ". Espera los resultados." : disponible ? "Elige una opción y confirma tu voto." : "Se acabó el tiempo. Espera los resultados."));
      const cartas = el("div", {class:"ab-cartas", role:"group", "aria-label":"Opciones A y B"});
      let confirmar;
      letrasAB.forEach(letra => cartas.append(tarjetaAB(f.item, letra, disponible, respuestaBinaria === letra, evento => {
        if (ocupado || f.ahora() >= f.finaliza) return;
        marcarOpcion(cartas, evento.currentTarget, letra, confirmar);
      })));
      partes.push(cartas);
      if (yaVoto) {
        const enLinea = f.jugadores.filter(j => j.online);
        partes.push(el("p", { class:"estado ok", role:"status" },
          "Tu voto está enviado. Han votado " + enLinea.filter(j => f.respuestas[j.id] !== undefined).length + " de " + enLinea.length + "."));
      } else if (disponible) {
        confirmar = botonAccion("Confirmar voto", "play", async () => {
          if (f.ahora() >= f.finaliza || !juego.validar(respuestaBinaria, f)) return;
          await transporte.responder(respuestaBinaria, f.q);
        });
        confirmar.disabled = !juego.validar(respuestaBinaria, f);
        partes.push(confirmar, el("small", {}, "Si prefieres no votar, deja pasar el tiempo."));
      }
      return partes;
    }
    // Un solo dispositivo: todos eligen y se registran sus votos, incluidos los que pasan.
    partes.push(el("p", {}, "Cuenten 3, 2, 1 y elijan a la vez."),
      el("div", { class:"ab-cartas", role:"group", "aria-label":"Opciones A y B" }, ...letrasAB.map(letra => tarjetaAB(f.item, letra))));
    const registro = el("div", { class:"ab-registro", role:"group", "aria-label":"Votos del grupo" });
    const conteo = el("p", { class:"ab-conteo", role:"status" });
    const irPendiente = el("button", {type:"button",class:"pendiente-ab","aria-label":"Ir a la primera persona sin voto"});
    irPendiente.onclick = () => {
      const fila = registro.querySelector(".ab-jugador:not(:has([aria-pressed=true]))");
      if (!fila) return;
      fila.querySelector("button").focus({preventScroll:true});
      fila.scrollIntoView({block:"nearest"});
    };
    const actualizarConteo = () => {
      const n = Object.keys(votosAB).length;
      const faltan = f.jugadores.length-n;
      irPendiente.hidden = !faltan || f.jugadores.length<5;
      irPendiente.textContent = "Buscar sin voto ↑";
      conteo.replaceChildren(n + " de " + f.jugadores.length + " votos", irPendiente);
    };
    for (const j of f.jugadores) {
      const botones = letrasAB.map(letra => el("button", {
        type:"button", class:"ab-voto " + claseAB(letra), "aria-pressed":String(votosAB[j.id] === letra),
        "aria-label":j.name + ": votar " + letra
      }, letra));
      const fila = el("div", {class:"ab-jugador"}, avatar(j, votosAB[j.id] ? 1 : -1),
        el("strong", {}, j.name), el("div", {class:"ab-botones"}, ...botones));
      botones.forEach((b, i) => b.addEventListener("click", () => {
        if (ocupado) return;
        const letra = letrasAB[i];
        if (votosAB[j.id] === letra) delete votosAB[j.id];
        else votosAB[j.id] = letra;
        botones.forEach((otro, k) => otro.setAttribute("aria-pressed", String(votosAB[j.id] === letrasAB[k])));
        fila.firstElementChild.replaceWith(avatar(j, votosAB[j.id] ? 1 : -1));
        actualizarConteo();
      }));
      registro.append(fila);
    }
    actualizarConteo();
    partes.push(registro, conteo, el("small", {}, "Repite la letra para quitar el voto. Se puede pasar."),
      botonAccion("Ver resultados", "play", () => {
        if (juego.validar(votosAB, f)) return transporte.responder({...votosAB}, f.q);
      }));
    return partes;
  }

  function resumenAB(item, r) {
    const resultados = el("div", { class:"ab-resultados" });
    for (const [letra, votos, porcentaje, i] of [["A", r.a, r.porcentajeA, 0], ["B", r.b, r.porcentajeB, 1]]) {
      const progreso = el("i"); progreso.style.width = porcentaje + "%";
      resultados.append(el("div", { class:"ab-result " + claseAB(letra) + (r.mayoria === letra ? " elegida" : "") },
        el("span", { class:"ab-letra" }, letra), el("strong", {}, item.opciones[i]),
        el("span", { class:"ab-porcentaje" }, porcentaje + "%"),
        el("div", { class:"ab-barra", role:"img", "aria-label":porcentaje + "% de los votos" }, progreso),
        el("small", {}, votos + (votos === 1 ? " voto" : " votos"))));
    }
    return resultados;
  }
  function mensajeAB(r) {
    return r.mayoria === null ? "Nadie votó en esta ronda" : r.mayoria === "empate" ? "¡Empate!" : "La mayoría eligió " + r.mayoria;
  }
  function pintarResultadoAB(f) {
    const r = juego.resumir(f.respuestas, f.jugadores);
    const partes = [cabecera(f), el("h1", { class:"pregunta-texto" }, f.item.text),
      el("p", { class:"ab-mayoria", role:"status", "data-opcion":r.mayoria }, mensajeAB(r)), resumenAB(f.item, r),
      el("p", { class:"ab-conteo" }, r.total + (r.total === 1 ? " voto · " : " votos · ") + r.sinRespuesta + " sin respuesta"),
      el("p", {}, r.total ? "¿Por qué eligieron esa opción? Comenten si quieren." : "Pueden pasar a la siguiente pregunta.")];
    if (r.total) partes.splice(3,0,el("div",{class:"reparto-ab","aria-hidden":"true"},
      ...[r.porcentajeA,r.porcentajeB].map((n,i)=>el("span",{style:"flex:"+n}, n>=25 ? (i?"B":"A")+" · "+n+"%" : ""))));
    if (f.esAnfitrion) {
      partes.push(botonAccion(f.q+1 >= f.total ? "Ver resultados finales" : "Siguiente pregunta", "play", () => transporte.siguiente(f.q)));
      partes.push(botonTerminar());
    } else partes.push(el("p", { class:"espera" }, "Esperando al anfitrión…"));
    return partes;
  }
  function pintarFinalAB(f) {
    const rondas = juego.final(f.historial, f.jugadores);
    const total = rondas.reduce((n, r) => n + r.total, 0);
    const empates = rondas.filter(r => r.mayoria === "empate").length;
    const partes = [fiestaFinal(f,"¡Así votamos!",[[rondas.length,"Dilemas"],[total,"Votos"],[empates,"Empates"]]),
      el("details", { class:"resumen-rondas" }, el("summary", {}, "Resultados de cada pregunta"),
        el("ol", { class:"ab-historial" }, ...rondas.map(r => el("li", {}, el("strong", {}, r.item.text),
          resumenAB(r.item, r), el("small", {}, mensajeAB(r) + " · " + r.total + (r.total === 1 ? " voto · " : " votos · ") + r.sinRespuesta + " sin respuesta")))))];
    if (f.esAnfitrion) partes.push(botonAccion("Jugar otra vez", "play", () => acciones.otraVez()));
    else partes.push(el("p", { class:"espera" }, "Esperando al anfitrión…"));
    partes.push(botonAccion("Volver al menú", "sec", () => acciones.salirMenu()));
    return partes;
  }

  function actualizarPresencia(grupo, f) {
    if (!grupo) return;
    let indice = 0;
    for (const j of f.jugadores) {
      const ficha = grupo.children[indice++];
      const listo = f.respuestas[j.id] !== undefined;
      if (ficha.title && ficha.classList.contains("ready") === listo) continue;
      if (ficha.title) ficha.classList.toggle("acaba-voto", listo);
      ficha.firstElementChild.replaceWith(avatar(j,listo ? 0 : 4));
      ficha.classList.toggle("ready", listo);
      ficha.title = j.name + (!j.online ? " sin conexión" : listo ? " ya respondió" : " sigue pensando");
      ficha.setAttribute("aria-label", ficha.title);
    }
  }
  function presencia(f) {
    const grupo = el("div", { class: "presence", "aria-label": "Estado de respuestas" });
    for (const j of f.jugadores) {
      grupo.append(el("span", { role: "img", class:j.online ? "" : "desconectado" },
        el("span"), el("small", {}, j.name)));
    }
    actualizarPresencia(grupo, f);
    return grupo;
  }
  function pintarPregunta(f) {
    const n = juego.votosPor(f.item), objetivos = online ? juego.objetivos(f.yo, f.jugadores) : f.jugadores;
    const yaVote = online && f.respuestas[f.yo] !== undefined;
    const rejilla = el("div", { class: "objetivos", role: "group", "aria-label": "Jugadores" });
    let confirmar;
    objetivos.forEach(j => {
      const b = el("button", { type: "button", class: "objetivo", "aria-pressed": String(seleccion.includes(j.id)), disabled: yaVote }, avatar(j, seleccion.includes(j.id) ? 4 : -1), el("strong", {}, j.name));
      b.addEventListener("click", () => {
        if (seleccion.includes(j.id)) seleccion = seleccion.filter(x => x !== j.id);
        else if (n === 1) seleccion = [j.id];
        else if (seleccion.length < n) seleccion = [...seleccion, j.id];
        else return decir(`Solo puedes elegir ${n}.`);
        objetivos.forEach((x,i) => marcarPersona(rejilla.children[i], x, seleccion.includes(x.id), 4));
        confirmar.setAttribute("aria-disabled",String(!seleccion.length));
      });
      rejilla.append(b);
    });
    const partes = [cabecera(f)];
    if (online) partes.push(relojPregunta(f, "Tiempo para votar"));
    partes.push(el("h1", { class: "pregunta-texto" }, f.item.text), el("p", {}, online ? juego.textos.instruccionOnline(n) : juego.textos.instruccionLocal(n)));
    if (!online) {
      const c = el("button", { type: "button", class: "btn sec" }, "Cuenta regresiva");
      const indicador=el("span",{class:"pulso-cuenta","aria-live":"assertive"},cuenta || "");
      c.append(indicador);
      c.addEventListener("click", () => {
        clearInterval(cuentaT);
        let k=3;
        const avanzar=()=>{
          if (k>=0) window.fiestaSound?.play(k ? "reloj" : "acierto");
          cuenta=k<0 ? null : k===0 ? "¡Señalen!" : String(k);
          const actual=caja.querySelector(".pulso-cuenta");
          if(actual) actual.replaceChildren(...(cuenta ? [el("b",{},cuenta)] : []));
          if(k--<0) clearInterval(cuentaT);
        };
        avanzar();
        cuentaT=setInterval(avanzar,800);
      });
      partes.push(c);
    }
    partes.push(rejilla);
    if (yaVote) {
      const enLinea = f.jugadores.filter(j => j.online), votaron = enLinea.filter(j => f.respuestas[j.id] !== undefined).length;
      partes.push(el("p", { class: "estado ok", role: "status" }, `Tu voto está enviado. Han votado ${votaron} de ${enLinea.length}.`));
    } else {

      partes.push(botonAccion(online ? "Confirmar voto" : "Ver resultado", "play", async () => {
        if (!seleccion.length) return;
        if (!juego.validar(seleccion, { item: f.item, yo: f.yo, jugadores: f.jugadores })) { decir("Esa elección no es válida."); throw new Error("elección inválida"); }
        await transporte.responder([...seleccion], f.q);
      }));
      confirmar=partes.at(-1);
      confirmar.setAttribute("aria-disabled",String(!seleccion.length));
    }
    return partes;
  }

  function pintarResultados(f) {
    const r = juego.resumir(f.respuestas, f.jugadores), max = Math.max(1, r.max);
    const ultima = f.q + 1 >= f.total;
    const partes = [cabecera(f), el("h1", { class:"pregunta-texto" }, f.item.text)];
    if (!r.ganadores.length)
      partes.push(el("p", { class:"titular", role:"status" }, juego.textos.titular(r, nombres)));

    // En las tablas plegadas, construir los retratos solo al consultar los votos.
    const filas = el("ul", { class:"barras" });
    function llenar() {
      for (const fila of r.filas) {
        const j = f.jugadores.find(x => x.id === fila.id);
        const gana = r.ganadores.includes(fila.id);
        const i = el("i");
        i.style.width = (fila.votos / max * 100) + "%";
        filas.append(el("li", { class:"fila-voto" + (gana ? " ganador" : "") },
          avatar(j, gana ? 3 : fila.votos ? 2 : 1), el("strong", { class:"nombre" }, j.name),
          el("div", { class:"barra-voto" }, i), el("span", { class:"cuenta-votos" }, String(fila.votos))));
      }
    }
    if (!online || r.filas.length > 6) {
      const tabla = el("details", {class:"tabla-compacta"},
        el("summary",{},"Ver votos de los " + r.filas.length + " jugadores"),filas);
      tabla.addEventListener("toggle", llenar, {once:true});
      partes.push(tabla);
    } else {
      llenar();
      partes.push(filas);
    }
    if (r.ganadores.length === 1 && f.q % 3 === 0) {
      const nombre = nombres(r.ganadores);
      const zona = el("div", {class:"defensa"});
      if (f.defensa) {
        const titulo = el("strong"), progreso = el("progress", {max:20});
        zona.append(titulo, el("span",{},nombre + ", tienes la palabra. Puedes pasar."), progreso);
        finDefensa = E.crearReloj({ finaliza:f.defensa, ahora:f.ahora,
          alTick: ms => {
            titulo.textContent = "¡Defiéndete! " + Math.ceil(ms/1000) + " s";
            progreso.value = ms/1000;
          },
          alTerminar: () => zona.replaceChildren(el("strong", {}, "¡Tiempo!"))
        });
      } else if (f.esAnfitrion) {
        zona.append(botonAccion("¡Defiéndete! · 20 s", "sec", () => transporte.defender(f.q)),
          el("p",{},nombre + " puede defenderse o pasar."));
      }
      if (zona.childElementCount) partes.splice(1,0,zona);
    }
    if(r.ganadores.length){
      const winners=f.jugadores.filter(j=>r.ganadores.includes(j.id));
      const titulo = winners.length > 1 ? "¡EMPATE!" : online && r.max === f.jugadores.length ? "¡UNÁNIME!" : "¡EL MÁS PROBABLE!";
      partes.splice(1,0,el("div",{class:"winner",role:"status"},el("strong",{},titulo),el("section",{class:"coronados vivo"},...winners.map((j,i)=>
        el("div",{class:"win",style:"--i:"+i},conSvg("div",{},figure(j.personaje,5,true)),el("span",{},j.name))))));
    }
    if (f.esAnfitrion) {
      partes.push(botonAccion(ultima ? "Ver resultados finales" : "Siguiente pregunta", "play", () => transporte.siguiente(f.q)));
      partes.push(botonTerminar());
    } else partes.push(el("p", { class: "espera" }, "Esperando al anfitrión…"));
    return partes;
  }

  function pintarFinal(f) {
    const { lista, porRonda } = E.ranking(juego, f.historial, f.jugadores);
    const j = id => f.jugadores.find(x => x.id === id);
    const lideres = lista.filter(e=>e.votos>0 && e.votos===lista[0].votos);
    const tabla = el("ol",{class:"tabla-final"},...lista.map(e=>{
      const lugar = 1 + lista.findIndex(x=>x.votos===e.votos);
      return el("li",{class:lideres.includes(e)?"destacado":""},
        el("b",{},e.votos ? String(lugar) : "–"),avatar(j(e.id),lideres.includes(e)?5:1),
        el("strong",{},j(e.id).name),el("span",{},e.votos+(e.votos===1?" voto":" votos")));
    }));
    const detalle = el("details", { class: "resumen-rondas" }, el("summary", {}, "Qué dijo el grupo en cada pregunta"),
      el("ul", {}, ...porRonda.map(r => el("li", {}, el("em", {}, r.item.corto || r.item.text), ": ", nombres(r.resumen.ganadores) || "nadie"))));
    const partes = [fiestaFinal(f,lideres.length>1?"¡Empate en la cima!":lideres.length?"¡El más probable!":"Sin votos",
      [[porRonda.length,"Preguntas"],[lista.reduce((n,e)=>n+e.votos,0),"Votos"]],
      lideres.length ? lideres.map(e=>j(e.id)) : f.jugadores,
      lista.filter(r=>r.votos).slice(0,3).map(r=>j(r.id).name+" · "+r.votos+(r.votos===1?" voto":" votos"))), tabla, detalle];
    if (f.esAnfitrion) partes.push(botonAccion("Jugar otra vez", "play", () => acciones.otraVez())); else partes.push(el("p", { class: "espera" }, "Esperando al anfitrión…"));
    const m = el("button", { type: "button", class: "btn sec" }, "Volver al menú"); m.addEventListener("click", () => acciones.salirMenu());
    partes.push(m);
    return partes;
  }

  let ultimoDado, previaShot, aceptaAdultos = false;
  contexto.alSalir(() => previaShot?.close());
  function pintarTurno(f) {
    const j = f.jugadores.find(j => j.id === f.turno);
    const puede = !online || f.yo === f.turno;
    const encabezado = cabecera(f);
    encabezado.setAttribute("class", "barra-turno barra-shot");
    const shot = botonAccion("Shots", "sec shot-lateral", () => {
      previaShot = abrirShot(botonAccion, () => transporte.salvavidas(f.q));
    });
    shot.append(el("span", {}, f.salvavidas + "/" + (f.total > 10 ? 2 : 1)));
    shot.disabled = !puede || f.fase !== "pregunta" || !!f.dado || !f.salvavidas;
    shot.setAttribute("aria-label", "Salvavidas Shot: " + f.salvavidas + " disponibles");
    encabezado.append(shot);
    const cerrado = f.fase === "resultados" && !f.dado;
    const partes = [encabezado, el("h1", {}, cerrado ? (f.item ? "¡Turno cerrado!" : "Turno pasado") : "Turno de " + (j?.name || "jugador"))];
    if (j && !cerrado) partes.push(el("div", {class:"shot-avatar"}, avatar(j,f.dado?2:Object.keys(f.respuestas).length?3:1)));
    const escogio = Object.values(f.respuestas).some(v => v !== undefined);
    if (f.dado) {
      const clave = f.q + ":" + f.turno + ":" + f.dado;
      if (ultimoDado?.clave !== clave) {
        if (f.fase==="pregunta") window.fiestaSound?.play("dado");
        ultimoDado = { clave, nodo: resultadoShot(f.dado, f.q, f.fase === "pregunta") };
      }
      if (f.fase === "resultados") ultimoDado.nodo.classList.remove("shot-tirada");
      partes.push(ultimoDado.nodo);
    } else ultimoDado=null;
    if (f.fase === "resultados") {
      if (f.item && !f.dado) partes.push(el("details",{class:"carta-anterior"},
        el("summary",{}, (f.item.type === "truth" ? "Verdad" : "Reto") + " de " + (j?.name || "jugador")),
        el("p",{},f.item.text)));
      const sigue = f.jugadores.find(p => p.id === f.siguiente);
      if (sigue) partes.push(el("div",{class:"relevo",role:"status"},avatar(sigue,1),
        el("div",{},el("small",{},online && f.yo === sigue.id ? "Te toca" : "Sigue"),el("strong",{},sigue.name))));
      if (f.esAnfitrion) partes.push(botonAccion(f.q+1 >= f.total ? "Ver final" : "Siguiente turno", "play", () => transporte.siguiente(f.q)), botonAccion("Volver al lobby o menú", "sec", () => acciones.terminar()));
      else partes.push(el("p", {}, "Esperando al anfitrión…"));
    } else if (f.dado) {
      if (puede || f.esAnfitrion) partes.push(botonAccion("Continuar", "play", () => transporte.revelar(f.q)));
      else partes.push(el("p",{class:"espera"},"Esperando al jugador de turno…"));
    } else if (!escogio) {
      partes.push(el("p", {}, puede ? "Elige una carta. Puedes pasar sin penalización." : "Esperando la elección…"));
      if (puede) {
        const elegir = (tipo, texto, clase) => botonAccion(texto, clase, async () => { await transporte.responder(tipo, f.q); if (online && tipo === "pass") await transporte.revelar(f.q); });
        partes.push(el("div", {class:"cartas-eleccion"}, elegir("truth","Verdad","play carta-verdad"), elegir("dare","Reto","play carta-reto")), elegir("pass","Pasar turno","sec"));
      }
      if (online && f.esAnfitrion && !puede) partes.push(botonAccion("Saltar turno", "sec", () => transporte.revelar(f.q)));
    } else {
      if (f.item) {
        const verdad = f.item.type === "truth";
        partes.push(el("div", {class:"desafio " + (verdad ? "verdad" : "reto")},
          el("span", {"aria-hidden":"true"}, verdad ? "V" : "R"),
          el("strong", {}, verdad ? "Verdad" : "Reto"),
          el("h2", {}, f.item.text),
          el("small", {}, "Para " + (j?.name || "quien juega"))));
      } else partes.push(el("h2", {}, "Turno pasado"));
      if (puede || f.esAnfitrion) partes.push(botonAccion(f.item ? "Terminar turno" : "Continuar", "play", () => transporte.revelar(f.q)));
    }
    return partes;
  }
  function pintarFinalTurnos(f) {
    const veces = tipo => f.historial.filter(h=>h.item?.type===tipo).length;
    const partes = [fiestaFinal(f,"¡Lo lograron!",[
      [Math.ceil(f.total/(f.grupo||f.jugadores.length)),"Rondas"],
      [veces("truth"),"Verdades"],[veces("dare"),"Retos"]])];
    if (f.esAnfitrion) partes.push(botonAccion("Jugar otra vez", "play", () => acciones.otraVez()));
    partes.push(botonAccion("Volver al menú", "sec", () => acciones.salirMenu()));
    return partes;
  }

  let catalogoRonda, consulta, poderes;
  contexto.alSalir(() => consulta?.cancelar());
  function dinamica(f,partes){
    if(f.error) return;
    if(f.fase==="final"){
      const lista=premios(juego,f);
      if(!online) partes.splice(-1,0,botonAccion("Cambiar juego","sec",()=>ir("catalogo",{modalidad:"local",origen:"menu"})));
      partes.splice(1,0,resumenNoche({
        sala:online ? acciones.codigo+"/"+f.sala.meta.created : "",
        id:online ? f.finaliza : f.semilla, juego:modo.id, ...cifrasClasicas(juego,f)
      }),tarjetaFinal);
      if(lista.length) partes.splice(1,0,el("section",{class:"premios"},el("strong",{},"🏆 Premios de la partida"),
        ...lista.map(([titulo,nombre,motivo])=>el("div",{},el("b",{},titulo),el("span",{},nombre),el("small",{},motivo)))));
      return;
    }
    const evento = sorpresa(f, turnos, juego, catalogoRonda);
    if (!evento) return;
    const nivel = f.sala?.meta.intensity ?? acciones.intensidad ?? 1;
    const texto = evento.frases[nivel - 1] ?? evento.frases[0];
    if (evento.consulta) {
      consulta ??= consultar(f, {...evento,texto}, online ? acciones.consulta(acciones.codigo,f.finaliza) : null, avatar, misiones.finConsulta);
      partes.unshift(consulta.zona);
      const siguiente = partes.find(n => n.matches?.("button.play"));
      if (siguiente) consulta.control(siguiente);
    } else {
      const tarjeta = cartelEvento(evento.id,evento,nivel);
      partes.unshift(tarjeta);
      if (["texto","exito","pacto"].includes(evento.id)) {
        const tipo = evento.id === "pacto" ? 2 : evento.id === "texto" ? 0 : evento.suerte < .6 ? 0 : evento.suerte < .9 ? 1 : 2;
        poderes ??= fetch("data/content/ruleta.json?v=19.3.0").then(r=>r.json()).catch(()=>null);
        poderes.then(datos => {
          const lista = datos?.niveles[nivel-1]?.[tipo]?.poderes;
          if (!lista || !tarjeta.isConnected) return;
          const reto = evento.id === "texto" ? "Si quieres, resume tu vida amorosa en tres palabras para ganar este poder." :
            evento.id === "pacto" ? "Si aceptas y cumples la segunda toma, ganas este poder." : "Poder desbloqueado";
          tarjeta.append(el("div",{class:"extra-poder"}, insignia(rarezas[tipo]),
            el("b",{},reto),el("span",{},lista[Math.floor(evento.suerte*997)%lista.length])));
        });
      }
    }
    return evento;
  }

  function pintar() {
    const f = foto; if (!f || cerrado || !contexto.vigente()) return;
    finDefensa?.();
    animacionReloj?.cancel();
    animacionReloj = barra = segundosTxt = null;
    if (f.fase === "lobby") { if (acciones.alLobby) acciones.alLobby(); return; }
    if (online && !aceptaAdultos && !f.error &&
        (f.sala?.meta?.intensity === 3 || f.pareja?.some(i => i.intensity === 3))) {
      caja.replaceChildren(el("h1", {}, turnos ? "Verdad o reto +18" : "Preguntas +18"),
        el("p", {}, "Esta partida incluye temas sexuales. Puedes pasar sin dar explicaciones."),
        botonAccion("Tengo 18 años o más y acepto", "play", () => { aceptaAdultos = true; pintar(); }),
        botonAccion(f.esAnfitrion ? "Volver a la sala" : "Salir de la sala", "sec",
          f.esAnfitrion ? acciones.terminar : acciones.rechazarAdultos));
      return;
    }
    social.barra.hidden = !!f.error || (online && !f.jugadores.some(j => j.id === f.yo));
    if(!f.error) social.colectiva(f,f.sala?.meta?.intensity ?? acciones.intensidad);
    const partes = f.error === "version"
      ? [el("h1", {}, "Tu versión del juego es distinta"), el("p", { role: "alert" }, "El anfitrión tiene otra versión de las preguntas. Recarga la página (Ctrl + F5) y vuelve a entrar a la sala."), botonAccion("Recargar", "play", () => location.reload())]
      : turnos ? (f.fase === "final" ? pintarFinalTurnos(f) : pintarTurno(f))
      : eleccion ? (f.fase === "pregunta" ? pintarPreguntaAB(f) : f.fase === "resultados" ? pintarResultadoAB(f) : pintarFinalAB(f))
      : f.fase === "pregunta" ? (confesion ? pintarConfesion(f) : pintarPregunta(f)) : f.fase === "resultados" ? (confesion ? pintarResultadoConfesion(f) : pintarResultados(f)) : (confesion ? pintarFinalConfesion(f) : pintarFinal(f));
    if (aviso) partes.push(el("p", { class: "aviso-lobby", role: "status" }, aviso));
    if(online&&!turnos&&!f.error&&f.fase==="pregunta"){
      const pos=partes.findIndex(x=>x?.classList?.contains("play"));
      partes.splice(pos<0?partes.length:pos,0,presencia(f));
    }
    const evento = dinamica(f,partes);
    if (!f.error) {
      misiones.actualizar(f, f.sala?.meta?.intensity ?? acciones.intensidad, evento, consulta?.activa);
      recordar(f);
    }
    caja.classList.toggle("entrada-ronda", caja.dataset.fase !== f.fase || caja.dataset.ronda !== String(f.q) ||
      (partes.some(n => n?.classList?.contains("desafio")) && !caja.querySelector(".desafio")));
    caja.dataset.ronda = f.q;
    caja.dataset.fase=f.fase;
    caja.replaceChildren(...partes);
  }

  const alFoto = f => {
    if (cerrado || !contexto.vigente()) return;
    const anterior = foto;
    if (consulta && anterior?.jugadores !== f.jugadores &&
        JSON.stringify(anterior?.jugadores.map(j=>[j.id,j.online])) !== JSON.stringify(f.jugadores.map(j=>[j.id,j.online]))) consulta.cancelar();
    if (previaShot?.open && (f.error || f.q !== anterior?.q || f.fase !== "pregunta" || f.dado || f.turno !== anterior?.turno)) previaShot.close();
    const cambio = !anterior || f.fase !== faseVista || f.q !== qVista || f.finaliza !== anterior.finaliza || f.error !== anterior.error;
    if (f.fase !== "final") faseCelebrada = false;
    foto = f;
    if (!anterior || anterior.fase !== f.fase || anterior.q !== f.q || anterior.error !== f.error) {
      consulta?.cancelar();
      consulta = null;
      catalogoRonda = catalogoEventos;
    }
    if (f.defensa && !anterior?.defensa && f.defensa > f.ahora()) window.fiestaSound?.play("defensa");
    else if (cambio && !f.error && f.fase !== "lobby") {
      const entrada = turnos ? (!online || f.turno === f.yo ? "turno" : "ronda")
        : eleccion ? "duelo" : confesion ? "confesion" : "foco";
      window.fiestaSound?.play(f.fase === "final" ? "final" : f.fase === "resultados"
        ? (turnos ? "resultado" : "revelar") : entrada);
    }
    if (cambio) {
      seleccion = []; respuestaBinaria = null; votosAB = Object.create(null); confirmandoFin = false; cuenta = null; clearInterval(cuentaT); clearTimeout(finT);
      if (pararReloj && (f.fase !== "pregunta" || f.error)) { pararReloj(); pararReloj = null; }
      faseVista = f.fase; qVista = f.q;
    }
    // Mientras votan los demás, no reconstruir personajes ni controles.
    const soloVotos = online && !turnos && !cambio && !f.error && f.fase === "pregunta" &&
      anterior.esAnfitrion === f.esAnfitrion && anterior.jugadores === f.jugadores &&
      JSON.stringify(anterior.respuestas[f.yo]) === JSON.stringify(f.respuestas[f.yo]);
    if (soloVotos) {
      actualizarPresencia(caja.querySelector(".presence"), f);
      const estadoVoto = caja.querySelector(".estado.ok");
      if (estadoVoto && f.respuestas[f.yo] !== undefined) {
        const enLinea = f.jugadores.filter(j => j.online);
        const n = enLinea.filter(j => f.respuestas[j.id] !== undefined).length;
        estadoVoto.textContent = confesion ? `Respuesta enviada. Han respondido ${n} de ${enLinea.length}.` : `Tu voto está enviado. Han votado ${n} de ${enLinea.length}.`;
      }
    } else pintar();
    if (cambio) window.scrollTo(0, 0);
    if (!turnos && cambio && online && f.fase === "pregunta" && !f.error) arrancarReloj(f);
    if (online) { revisarReveal(); if (acciones.relevo) acciones.relevo.revisar(f.sala); }
  };
  const dejar = transporte.suscribir(alFoto, online ? { alSalir: acciones.alSalir } : undefined);
  contexto.alSalir(() => { cerrado = true; finDefensa?.(); animacionReloj?.cancel(); dejar(); revelador?.detener(); if (pararReloj) pararReloj(); clearInterval(cuentaT); clearTimeout(avisoT); clearTimeout(finT); if (acciones.relevo) acciones.relevo.detener(); });
}
