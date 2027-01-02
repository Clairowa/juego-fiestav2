import { frame, button, face } from "./studio.js?v=20.5.0";
import { figure, modes, gestoPropio, actitud } from "./figuras.js?v=20.5.0";
import { invitados, encode } from "./portrait.js?v=20.5.0";
// Menú y accesos compartidos. El catálogo se descarga solo al abrirlo.
import { el, conSvg } from "./dom.js?v=20.5.0";
import { ir, regresar } from "./navigation.js?v=20.5.0";
import { entradaSala } from "./unirse.js?v=20.5.0";
import { estado, salaGuardada } from "./state.js?v=20.5.0";

const ICONS = {
  pen: '<path d="m4 16 12-12q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4M4 16l4 4"/>',
  phone: '<rect x="5" y="1.8" rx="3" width="14" height="20.4"/><path d="M10 18.2h4"/>',
  wifi: '<path d="M2 8a15.6 15.6 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 16a5.4 5.4 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>',
  enter: '<path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6M2 12h13m-5-5 5 5-5 5"/>',
  create: '<circle cx="9" cy="7" r="4"/><path d="M2 20v-1a6.8 6 0 0 1 11-4M19 11v8m-4-4h8"/>',
  users:
    '<circle cx="8.5" cy="8" r="3.5"/><path d="M2 20v-1a6.5 6 0 0 1 13 0v1m0-15a3.3 3.3 0 0 1 0 6m3 2q4 1 4 7"/>',
  play: '<path d="M6 4q0-1.4 1.6-.6l13 7.5q1.5 1 0 2l-13 7.5Q6 21 6 20Z" fill="currentColor"/>',
  book: '<path d="M2 4q5-1.4 10 2 6-3 10-2v15q-5-1.4-10 2-5-3.4-10-2ZM12 6v15"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  cambiar: '<path d="M3 8h17l-4-4m5 12H4l4 4"/>',
  cerrar: '<path d="m5 5 14 14M5 19 19 5"/>',
  back: '<path d="M21 12H4M11 5l-7 7 7 7"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  luna: '<path stroke-linejoin="round" d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',
  "sound-off": '<path d="M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5"/>',
  "sound-on": '<path d="M3 9v6h4l5 4V5L7 9H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  auto: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-1 2 3-2 3v2l2 3-2 3-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-3 2-3v-2L2 8l2-3 3 1 2-1z"/>',
};
export const icon = (nombre) =>
  conSvg(
    "span",
    { class: "club-icon", "aria-hidden": "true" },
    `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${ICONS[nombre]}</svg>`,
  );

function botonVolver(destino, datos) {
  const b = el("button", { type: "button", class: "volver" }, "← Volver");
  b.addEventListener("click", () => regresar(destino, datos));
  return b;
}

export function controlesRapidos(contexto) {
  const esNoche = () => document.documentElement.dataset.theme === "dark";
  const tema = button("", () => window.fiestaTema.elegir(esNoche() ? "light" : "dark"), "icon-btn");
  function pintarTema() {
    tema.replaceChildren(icon(esNoche() ? "sol" : "luna"));
    tema.title = esNoche() ? "Cambiar a Día" : "Cambiar a Noche";
    tema.ariaLabel = tema.title;
  }
  pintarTema();
  // En Automático el sistema puede cambiar el tema mientras el menú está abierto.
  const cambiosTema = new MutationObserver(pintarTema);
  cambiosTema.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  contexto.alSalir(() => cambiosTema.disconnect());

  const sonido = el("button", { type: "button", class: "icon-btn" });
  function pintarSonido() {
    const activo = !!window.fiestaSound?.enabled();
    sonido.replaceChildren(icon(activo ? "sound-on" : "sound-off"));
    sonido.setAttribute("aria-pressed", String(activo));
    sonido.setAttribute("aria-label", activo ? "Desactivar sonido" : "Activar sonido");
  }
  sonido.addEventListener("click", () => {
    window.fiestaSound?.toggle();
    pintarSonido();
  });
  pintarSonido();
  return [tema, sonido];
}

// La vista previa comparte los retratos con la sala. Cada gesto sustituye al anterior.
function escenario(perfil, contexto) {
  const otros = invitados.slice(0,3).map(encode).filter((p) => p.color !== perfil.personaje.color);
  const elenco = [otros[0], otros[1], perfil.personaje];
  const tiempos = new Map();
  const fila = el("div", { class: "group" });
  const reposo = (i) => conSvg("span", {}, figure(elenco[i]));
  const actores = elenco.map((_, i) => {
    const propio = i === 2;
    const b = button("", () => reaccion(i, actitud(elenco[i]) ? gestoPropio(elenco[i]) : Math.floor(Math.random() * 3)), propio ? "principal" : "invitado");
    b.ariaLabel = propio ? "Hacer reaccionar a mi personaje" : "Animar personaje " + (i + 1);
    b.style.setProperty("--pausa", -i * 0.81 + "s");
    b.replaceChildren(reposo(i));

    fila.append(b);
    return b;
  });
  function reaccion(i, k) {
    if (!contexto.vigente() || document.hidden) return;
    clearTimeout(tiempos.get(i));
    const b = actores[i];
    b.firstElementChild.replaceWith(conSvg("span", { class: modes[k][0] }, figure(elenco[i], k)));
    tiempos.set(
      i,
      setTimeout(() => {
        b.firstElementChild.replaceWith(reposo(i));
        tiempos.delete(i);
      }, 1300),
    );
  }
  const inicio = setTimeout(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) reaccion(2, 0);
  }, 850);
  contexto.alSalir(() => {
    clearTimeout(inicio);
    tiempos.forEach((t) => clearTimeout(t));
  });
  return fila;
}

export function marca(small = false) {
  const top =
    '<text x="140" y="81" text-anchor="middle" font-size="91" textLength="263" lengthAdjust="spacingAndGlyphs" fill="var(--red)" stroke="var(--ink)" paint-order="stroke fill" stroke-width="5.5" font-family="PartyTitle">FIESTA</text>';
  const down =
    '<g transform="translate(56 76) rotate(-5 84 27)"><rect y="5" width="168" height="55" rx="12" fill="var(--ink)"/><rect width="168" height="55" rx="12" fill="var(--sun)" stroke-width="4"/><text x="84" y="44" text-anchor="middle" fill="var(--ink)" stroke="none" font-family="PartyTitle" letter-spacing="1.1" font-size="46">PARTY</text></g>';
  const placa = small ? '<g transform="translate(216 -91) scale(1.22)">' + down + "</g>" : down;
  return conSvg(
    "h1",
    { class: "marca-fiesta", "aria-label": "Fiesta Party" },
    `<svg aria-hidden="true" viewBox="0 0 ${small ? "476 108" : "280 154"}" stroke="var(--ink)" stroke-linejoin="round"><g transform="translate(0 6)" style="filter:brightness(.14)">${top}</g>${top}${placa}</svg>`,
  );
}
export function libro() {
  return conSvg(
    "span",
    { class: "libro", "aria-hidden": "true" },
    `<svg viewBox="0 0 92 78" fill="none" stroke="var(--ink)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-7 46 43)" stroke-width="3.3">
 <path fill="#2abbaa" d="M7 21q21-6 39 4 21-10 39-4v46q-22-4-38 4Q29 63 7 66Z"/>
 <path fill="#ffdf8b" d="M11 18q17-6 35 5 20-10 34-4v42q-20-2-34 7-15-10-35-8Z"/>
 <path fill="#fffcf2" d="M16 11q16-3 30 8 14-10 29-7v43q-14-2-29 10-13-11-30-11Z"/>
 <path d="M46 19v45m9-35 12-3m-12 12 12-3m-12 12 9-3" stroke-width="2.9"/>
 <path fill="#ff6955" d="M60 14v13l6-5 5 2V12Z" stroke-width="2.3"/>
 <path fill="#ffcb31" d="m31 22 3 8 8 2-6 6 1 8-7-5-7 3 2-8-5-7 8 1Z" stroke-width="2.3"/>
 </g>
 <g fill="#ffce36"><path d="M82 1q0 8 9 10-8 0-10 10-1-9-9-10Q81 10 82 1Z"/><path d="M10 6 5 1m1 14-5-1" stroke="#f79520" stroke-width="4"/></g></svg>`,
  );
}
function confeti() {
  const estrella = '<path d="M20 1q2 16 19 19-17 2-19 19Q17 22 1 20 18 17 20 1Z"/>';
  const rayo = '<path d="M23 0 3 23h14l-4 17L38 13H23Z"/>';
  const trazo =
    '<path d="M1 35q4-17 17-19c18-2 6 17 0 7S32 0 39 2" stroke="var(--texto)" stroke-width="5" fill="none"/>';
  const brillo = '<path d="m10 32-9-1m17-9L5 10M30 13 29 1" stroke="currentColor" stroke-width="5"/>';
  const papel = '<rect x="13" y="4" width="14" height="32" rx="3"/>';
  const piezas = [
    [5, 19, 10, rayo, "sun", -13],
    [82, 26, 10, estrella, "mint", 12],
    [10, 35, 6, trazo, "ink", -5],
    [20, 41, 5.5, estrella, "pink"],
    [84, 7, 7, brillo, "red", 75],
    [34, 55, 7, brillo, "sol-local", -5],
    [65, 55, 7, brillo, "sol-local", 70],
    [73, 39, 5.5, papel, "red", 31],
    [10, 7, 6, estrella, "pink", 8],
    [90, 41, 5.4, estrella, "sun"],
    [4, 55, 4.5, papel, "mint", -35],
    [86, 53, 5, papel, "lila-local", 35],
  ];
  return conSvg(
    "span",
    { class: "confeti", "aria-hidden": "true" },
    piezas
      .map(
        ([x, y, w, d, c, r = 0]) =>
          `<svg viewBox="0 0 40 40" style="left:${x}%;top:${y}%;width:${w}%;rotate:${r}deg;color:var(--${c})" fill="currentColor" stroke="var(--ink)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`,
      )
      .join(""),
  );
}
export function opcionesJuego(m, tipo, antes = () => {}) {
  const jugar = (modo) => {
    estado.modalidad = modo;
    if (modo === "online") ir("sala-nueva", { juego: m.id });
    else ir("local-jugadores", { juegoGuia: m.id, titulo: m.nombre, min: m.min, max: m.max });
  };
  const opciones = m.modalidades.filter((x) => tipo === "todos" || x === tipo);
  return opciones.map((modo, i) => {
    return button(
      modo === "local" ? "Un solo celular" : "Crear sala",
      () => {
        antes();
        jugar(modo);
      },
      i ? "btn sec" : "btn play",
    );
  });
}
export function accesosSala(abrir) {
  const crear = button("", () => ir("sala-nueva"), "t");
  crear.append(icon("create"), "Crear sala");
  const unirse = button("", () => abrir(), "b");
  unirse.setAttribute("aria-haspopup", "dialog");
  unirse.append(icon("enter"), "Unirme");
  return el("div", { class: "salas-menu" }, crear, unirse);
}
export function pintarMenu(app, datos = {}, contexto) {
  const perfil = estado.perfil;
  if (!perfil) {
    ir("perfil");
    return;
  }
  const shell = frame(app, contexto);
  shell.className = "inicio";
  shell.getRootNode().host.classList.add("menu-inicio");
  const guia = () => ir("catalogo", { consulta: true });
  const jugador = button("", () => ir("perfil", { volver: true }), "chip");
  jugador.append(face(perfil.personaje, 32), el("strong", {}, perfil.nombre), icon("pen"));
  jugador.ariaLabel = "Editar mi personaje";
  const [tema, sonido] = controlesRapidos(contexto);
  const settings = button("", () => ir("ajustes"), "icon-btn");
  settings.ariaLabel = "Ajustes";
  settings.append(icon("settings"));
  const escena = el("div", { class: "escena-inicio" }, confeti(), marca(), escenario(perfil, contexto));
  const jugar = button("", () => ir("catalogo"), "y playNow");
  jugar.append(icon("play"), "JUGAR");
  const ayuda = button("", guia, "como-jugar");
  ayuda.append(
    libro(),
    el("span", {}, "Cómo se juega", el("small", {}, "Reglas, eventos y beneficios")),
    icon("chev"),
  );
  const sala = salaGuardada();
  const abrir = entradaSala(contexto, () => {
    if (!salaGuardada()) shell.querySelector(".reingreso")?.remove();
  });
  shell.append(el("header", {}, jugador, tema, sonido, settings));
  if (!estado.guardadoOk) shell.append(el("small", { role: "alert" }, "El navegador no pudo guardar tu perfil."));
  if (sala)
    shell.append(
      button(
        "Volver a tu sala · " + sala,
        () => abrir({ codigo: sala, auto: true }),
        "t reingreso",
      ),
    );
  shell.append(escena, jugar, accesosSala(abrir), ayuda);
  if (estado.salaPendiente) {
    const codigo = estado.salaPendiente;
    estado.salaPendiente = null;
    abrir({ codigo });
  }
}

export function pintarPronto(
  app,
  {
    titulo = "Próximamente",
    texto = "Esta parte está en camino.",
    sinChip = false,
    volverA = "menu",
    datosVolver = {},
  } = {},
) {
  const volver = el(
    "button",
    { type: "button", class: "btn play" },
    volverA === "menu" ? "Volver al menú" : "Volver",
  );
  volver.addEventListener("click", () => ir(volverA, datosVolver));
  app.append(
    el(
      "section",
      { class: "tarjeta" },
      botonVolver(volverA, datosVolver),
      sinChip ? "" : el("span", { class: "chip pronto" }, "Próximamente"),
      el("h1", {}, titulo),
      el("p", {}, texto),
      volver,
    ),
  );
}

function selectorTema() {
  const tema = window.fiestaTema;
  const grupo = el("div", { class: "ajustes-opciones", role: "group", "aria-labelledby": "titulo-tema" });
  for (const [valor, nombre] of [
    ["auto", "Automático"],
    ["light", "Día"],
    ["dark", "Noche"],
  ]) {
    const boton = el(
      "button",
      {
        type: "button",
        class: "btn sec",
        "aria-pressed": String(tema.opcion === valor),
      },
      icon({ auto: "auto", light: "sol", dark: "luna" }[valor]),
      nombre,
    );
    boton.addEventListener("click", () => {
      tema.elegir(valor);
      for (const opcion of grupo.children) {
        opcion.setAttribute("aria-pressed", String(opcion === boton));
      }
    });
    grupo.append(boton);
  }
  return grupo;
}

export function pintarAjustes(app) {
  const zona = el("div", { class: "zona-conexion" });
  const audio = window.fiestaSound;
  const sonido = el("button", { type: "button", class: "sonido-control" });
  const espera = el("button", { type:"button", class:"sonido-control", "aria-label":"Sonido de espera" });
  const muestra = el("button", { type: "button", class: "escuchar" }, "Probar efecto");
  const valor = el("output", { for: "volumen" });
  const volumen = el("input", {
    type: "range",
    id: "volumen",
    min: 5,
    max: 100,
    step: 5,
    value: audio?.volumen() ?? 100,
  });
  function reflejar() {
    const activo = !!audio?.enabled();
    sonido.setAttribute("aria-pressed", String(activo));
    sonido.replaceChildren(icon(activo ? "sound-on" : "sound-off"), activo ? "Activado" : "Silenciado");
    const fondo = !!audio?.ambiente();
    espera.textContent = fondo ? "Activado" : "Desactivado";
    espera.setAttribute("aria-pressed", String(fondo));
    volumen.disabled = muestra.disabled = !activo;
    valor.textContent = volumen.value + " %";
  }
  espera.onclick = () => {
    audio?.alternarAmbiente();
    reflejar();
  };
  sonido.onclick = () => {
    audio?.toggle();
    reflejar();
  };
  volumen.oninput = () => {
    valor.textContent = volumen.value + " %";
  };
  volumen.onchange = () => {
    audio?.ajustar(volumen.valueAsNumber);
    audio?.play("acierto");
  };
  muestra.onclick = () => audio?.play("dado");
  reflejar();
  const probar = el("button", { type: "button", class: "btn sec" }, "Probar conexión con Firebase");
  probar.addEventListener("click", () =>
    import("./connection-status.js?v=20.5.0").then((m) => m.probarConexion(zona)),
  );
  app.append(
    el(
      "section",
      { class: "tarjeta preferencias" },
      el("header", {}, botonVolver("menu"), el("h1", {}, "Ajustes")),
      el(
        "section",
        {},
        el("h2", { id: "titulo-tema" }, "Tema"),
        selectorTema(),
        el("p", {}, "Automático sigue el tema de tu celular."),
      ),
      el(
        "section",
        {},
        el("header", {}, el("h2", {}, "Sonido"), sonido),
        el("label", { for: "volumen" }, "Volumen de efectos", valor),
        volumen,
        muestra,
        el("div", { class:"ajuste-espera" }, el("strong", {}, "Sonido de espera"), espera),
        el("p", {}, "Con el sonido activo, escucharás notas suaves mientras esperas tu turno."),
      ),
      el(
        "details",
        {},
        el("summary", {}, "Conexión en línea"),
        el("p", {}, "Comprueba si puedes conectarte a las salas."),
        probar,
        zona,
      ),
    ),
  );
}
