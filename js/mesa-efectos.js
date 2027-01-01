// Presentación de la mesa. Comparar dos vistas evita repetir los efectos al
// reconectar, al enviar una pista o al volver a mostrar una carta privada.
import { el } from "./dom.js?v=20.3.0";
import { celebrar } from "./marcador.js?v=20.3.0";

export function transicion(antes, v) {
  if (!antes || antes === v) return "";
  if (antes.fase === "bomba") {
    if (v.fase === "fin" || v.fase === "prepara" || v.fase === "rescate") return "explosion";
    if (v.fase === "bomba" && antes.turn !== v.turn) return "pase";
  }
  if (v.fase === "listo" && v.panel?.tipo === "equipos" && antes.fase !== "listo")
    return "equipo";
  if (v.fase === "describe" && antes.fase === "describe" &&
      v.turn === antes.turn && v.efecto?.carta !== antes.efecto?.carta)
    return v.efecto?.accion || "";
  return "";
}

// Los puntos y el veredicto se muestran únicamente en vistas ya reveladas.
export function desenlace(v) {
  if (v.fin) {
    const {tipo, valores} = v.panel || {};
    if (tipo === "equipos" || tipo === "puntos") {
      const max = Math.max(...valores);
      if (valores.filter(n => n === max).length > 1) return "empate";
    }
    return "final";
  }
  if (v.fase === "identidad" || v.fase === "cuadro")
    return v.efecto?.puntos ? "acierto" : "sin-punto";
  if (v.fase === "revela" || v.fase === "autoria")
    return v.panel?.aciertos?.length ? "acierto" : "revelacion";
  return "";
}

export function progreso(inicio, fin, ahora) {
  return Math.max(0, Math.min(1, (fin - ahora) / (fin - inicio)));
}

// Un solo reloj por pantalla. CSS interpola entre los extremos y la misma
// alarma actualiza las cifras o la versión sin movimiento, sin recrear nodos.
export function mostrarTiempo(tarjeta, v, reloj, ahora) {
  let fin = v.clock;
  const duracion = (v.duracion || 45)*1000;
  const montaje = ahora();
  let inicio = fin - duracion;
  const barra = el("div", { class: "tiempo-mesa", "aria-hidden": "true" }, el("i", {}));
  const contador = el("span", { class: "chip suave tiempo-turno" });
  const pista = v.pistas && el("div", {class:"pista-dibujo", role:"status"});
  if (pista) tarjeta.append(pista);
  tarjeta.prepend(contador, barra);
  barra.style.setProperty("--duracion", (fin - inicio) + "ms");
  barra.style.setProperty("--desfase", Math.min(0, inicio - ahora()) + "ms");
  let anterior;
  function tick() {
    const t = ahora();
    const segundos = Math.max(0, Math.ceil((fin - t) / 1000));
    if (segundos && segundos<=3 && anterior>segundos) window.fiestaSound?.play("reloj");
    anterior=segundos;
    contador.textContent = segundos + " s";
    contador.classList.toggle("ultimos", segundos > 0 && segundos <= 3);
    if (pista && segundos <= 40) {
      const [total, inicial] = v.pistas;
      const etapa = segundos <= 20 ? "inicial" : "cantidad";
      if (pista.dataset.etapa !== etapa) {
        pista.dataset.etapa = etapa;
        pista.setAttribute("aria-label", total + " letras y espacios" +
          (etapa === "inicial" ? " · Empieza con " + inicial : ""));
        for (let i = 0; i < total; i++) {
          const letra = i === 0 && etapa === "inicial" ? inicial : "_";
          if (pista.children[i]) pista.children[i].textContent = letra;
          else pista.append(el("span", {"aria-hidden":"true"}, letra));
        }
      }
    }
    tarjeta.classList.toggle("urgente", segundos <= 10);
    barra.style.setProperty("--restante", progreso(inicio, fin, t));
    if (segundos) reloj.hasta(fin - (segundos - 1) * 1000, tick);
  }
  tick();
  return nuevoFin => {
    reloj.parar();
    fin = nuevoFin;
    inicio = fin - duracion;
    barra.style.setProperty("--desfase", Math.min(0, inicio - montaje) + "ms");
    tick();
  };
}

function temporal(padre, nodo) {
  nodo.setAttribute("aria-hidden", "true");
  const retirar = e => { if (e.target === nodo) nodo.remove(); };
  nodo.addEventListener("animationend", retirar);
  nodo.addEventListener("animationcancel", retirar);
  padre.append(nodo);
}

export function efectosMesa(box, tarjeta, antes, v, programarAviso) {
  // Cada pase arranca en un punto distinto del susto. Nunca consulta el plazo real.
  if (v.fase === "bomba") {
    const mecha = tarjeta.querySelector(".mecha");
    const cuerpo = mecha?.querySelector("circle");
    if (cuerpo) {
      const rojo = cuerpo.cloneNode();
      rojo.classList.add("falsa-alarma");
      cuerpo.after(rojo);
      const ciclo = 5 + Math.random() * 5;
      mecha.style.setProperty("--ciclo", ciclo + "s");
      const salto = Math.random() * ciclo;
      mecha.style.setProperty("--salto", -salto + "s");
      // Primer destello rojo del ciclo visual, independiente de la explosión.
      const retraso = (1.25*ciclo-salto)%ciclo;
      if (retraso>.5 && window.fiestaSound?.enabled()) programarAviso?.(1000*retraso);
    }
  }
  const cambio = transicion(antes, v);
  if (v.fase === "describe" && (cambio || antes?.fase !== "describe"))
    tarjeta.classList.add("nueva-carta");
  if (!cambio || document.hidden || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  if (cambio === "pase") {
    const bomba = tarjeta.querySelector(".mecha svg");
    const destino = box.querySelector(".turn-avatar") || box.querySelector(".barra-turno .chip");
    if (!bomba || !destino) return;
    const a = bomba.getBoundingClientRect(), b = destino.getBoundingClientRect();
    const vuelo = el("span", { class: "vuelo-bomba" }, bomba.cloneNode(true));
    vuelo.style.setProperty("--dx", (b.x + b.width / 2 - a.x - a.width / 2) + "px");
    vuelo.style.setProperty("--dy", (b.y + b.height / 2 - a.y - a.height / 2) + "px");
    temporal(tarjeta.querySelector(".mecha"), vuelo);
  } else if (cambio === "explosion") {
    tarjeta.classList.add("explosion-bomba");
    const chispas = celebrar(16, 12);
    chispas.classList.add("chispas");
    box.append(chispas);
    temporal(tarjeta, el("div", { class: "vida-rota" },
      el("span", {}, "♥"), el("span", {}, "♥")));
  } else if (cambio === "equipo") {
    const luna = v.panel.activo === 1;
    temporal(tarjeta, el("div", { class: "anuncio-equipo" + (luna ? " luna" : "") },
      luna ? "☾ Turno de Luna" : "☀ Turno de Sol"));
  } else {
    const sello = { acierto: "¡Acierto!", anular: "Anulada", pasar: "Pase" }[cambio];
    if (!sello) return;
    // Nunca reutilizar el DOM de la carta privada en la vista del otro equipo.
    temporal(tarjeta, el("div", { class: "salida-tabu salida-" + cambio },
      el("strong", {}, antes.actor && v.actor ? antes.title : "Palabra prohibida"),
      el("b", {}, sello)));
  }
}

// Solo información pública de la fase. El sonido nunca distingue roles o respuestas.
export function sonidoMesa(antes,v) {
  const efecto = transicion(antes,v);
  if (efecto === "explosion") return efecto;
  if (v.fin) return "final";
  if (efecto && efecto !== "equipo") return efecto;
  if (antes?.fase === v.fase && antes.turn === v.turn) {
    if (antes.rev === v.rev) return null;
    if (v.fase === "actuar") return v.efecto?.racha ? "acierto" : "pasar";
    if (v.fase === "dibujar" || v.fase === "describe") return null;
  }
  return ({
    declarar:"secreto", evidencia:"carta", acusar:"voto", captura:"alarma", veredicto:"revelar",
    buzon:"secreto", elegir:"secreto", lanzar:"suspenso", girar:"moneda", decidir:"resultado", destino:"revelar",
    color:"clic", mentir:"secreto", suerte:"dado", caja:"resultado", veintiuno:"carta", manoFinal:"resultado",
    rol:"secreto", debate:"suspenso", empate:"suspenso", voto:"voto",
    bomba:"alarma", secreto:"secreto", predice:"voto", revela:"revelar",
    autoria:"revelar", describe:"tabu", actuar:"escena", dibujar:"lapiz",
    cuadro:"resultado", preguntar:"identidad", identidad:"revelar"
  })[v.fase] || "turno";
}
