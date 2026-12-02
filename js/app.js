// Arranque de Fiesta Party (Etapa 1.5): solo muestra el estado de la conexión con Firebase.
// En la Etapa 2 este archivo pasará a llamar a la pantalla de perfil cuando la conexión esté lista.
import { connect, getUid } from "./firebase.js";

const raiz = document.getElementById("app");

const MENSAJES = {
  "config-incompleta": d => ["Falta conectar Firebase",
    `Abre config.js y reemplaza cada PEGA_AQUI con los datos de tu proyecto. Pendientes: ${d}.`],
  "database-url": d => ["La dirección de la base de datos no es válida",
    `Revisa databaseURL en config.js. Debe verse como https://tu-proyecto-default-rtdb.firebaseio.com (o terminar en firebasedatabase.app). Valor actual: ${d}`],
  "api-key": () => ["La apiKey no es válida",
    "Copia de nuevo la apiKey desde la consola de Firebase (Configuración del proyecto → Tus apps)."],
  "auth-desactivada": () => ["La Autenticación Anónima no está activada",
    "En la consola de Firebase ve a Compilación → Authentication → Método de acceso → Anónimo, y actívalo."],
  "red": () => ["No hay conexión con Firebase",
    "Revisa tu internet. Si usas un bloqueador de anuncios o un antivirus, desactívalo para este sitio y recarga."],
  "timeout-auth": () => ["El inicio de sesión tardó demasiado",
    "Revisa tu internet y los bloqueadores de anuncios, y confirma que Authentication está activada en Firebase."],
  "timeout-bd": () => ["La base de datos no respondió a tiempo",
    "Revisa tu internet y los bloqueadores de anuncios. Confirma que Realtime Database está creada y que databaseURL es la correcta."],
  "desconocido": () => ["No se pudo conectar",
    "Abre la consola del navegador (F12) y copia el error que aparece."]
};

function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
  nodo.append(...hijos);
  return nodo;
}

function pintar(...nodos) { raiz.replaceChildren(...nodos); }

function mostrarCargando() {
  pintar(el("section", { class: "tarjeta", role: "status" },
    el("div", { class: "spinner", "aria-hidden": "true" }),
    el("h1", {}, "Conectando…"),
    el("p", {}, "Preparando la fiesta.")));
}

function mostrarListo() {
  const uid = (getUid() || "").slice(0, 6);
  pintar(el("section", { class: "tarjeta ok", role: "status" },
    el("h1", {}, "¡Conectado!"),
    el("p", {}, "Los cimientos están listos (Etapa 1.5)."),
    el("p", {}, `Sesión anónima: ${uid}…`),
    el("p", {}, "Siguiente paso: perfil y personajes (Etapa 2).")));
}

function mostrarError(err) {
  const codigo = MENSAJES[err?.code] ? err.code : "desconocido";
  const [titulo, ayuda] = MENSAJES[codigo](err?.detail ?? "");
  const reintentar = el("button", { class: "boton", type: "button" }, "Reintentar");
  reintentar.addEventListener("click", iniciar);
  const detalle = el("details", {},
    el("summary", {}, "Detalles técnicos"),
    el("code", {}, `${codigo}${err?.detail ? ": " + err.detail : ""}`));
  pintar(el("section", { class: "tarjeta error", role: "alert" },
    el("h1", {}, titulo), el("p", {}, ayuda), reintentar, detalle));
}

async function iniciar() {
  mostrarCargando();
  try {
    await connect();
    mostrarListo();
  } catch (err) {
    console.error("[Fiesta Party] Conexión fallida:", err);
    mostrarError(err);
  }
}

iniciar();
