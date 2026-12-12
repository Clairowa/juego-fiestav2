// Prueba de conexión con Firebase. Firebase se carga solo cuando se pide, así que el perfil y los menús
// funcionan aunque falle el CDN, config.js o haya un bloqueador de anuncios.
import { el } from "./dom.js?v=11.6.1";

const MENSAJES = {
  "config-incompleta": d => ["Falta conectar Firebase", `Abre config.js y reemplaza cada PEGA_AQUI con los datos de tu proyecto. Pendientes: ${d}.`],
  "database-url": d => ["La dirección de la base de datos no es válida", `Revisa databaseURL en config.js. Debe verse como https://tu-proyecto-default-rtdb.firebaseio.com (o terminar en firebasedatabase.app). Valor actual: ${d}`],
  "api-key": () => ["La apiKey no es válida", "Copia de nuevo la apiKey desde la consola de Firebase (Configuración del proyecto → Tus apps)."],
  "auth-desactivada": () => ["La Autenticación Anónima no está activada", "En la consola de Firebase ve a Compilación → Authentication → Método de acceso → Anónimo, y actívalo."],
  "red": () => ["No hay conexión con Firebase", "Revisa tu internet. Si usas un bloqueador de anuncios o un antivirus, desactívalo para este sitio y recarga."],
  "timeout-auth": () => ["El inicio de sesión tardó demasiado", "Revisa tu internet y los bloqueadores de anuncios, y confirma que Authentication está activada en Firebase."],
  "timeout-bd": () => ["La base de datos no respondió a tiempo", "Revisa tu internet y los bloqueadores de anuncios. Confirma que Realtime Database está creada y que databaseURL es la correcta."],
  "no-carga-firebase": () => ["No se pudo cargar Firebase", "Revisa tu internet, desactiva el bloqueador de anuncios y confirma que config.js existe junto a index.html."],
  "desconocido": () => ["No se pudo conectar", "Abre la consola del navegador (F12) y copia el error que aparece."]
};

// Convierte un error de conexión en un título y una ayuda comprensibles (lo usan también las salas).
export function explicarError(err) {
  const codigo = MENSAJES[err && err.code] ? err.code : "desconocido";
  const [titulo, ayuda] = MENSAJES[codigo]((err && err.detail) || "");
  return { codigo, titulo, ayuda };
}

export async function probarConexion(zona) {
  zona.replaceChildren(el("p", { class: "estado", role: "status" }, "Conectando…"));
  try {
    let fb;
    try { fb = await import("./firebase.js?v=11.6.1"); }
    catch (err) { throw Object.assign(new Error("firebase.js"), { code: "no-carga-firebase", detail: err && err.message }); }
    await fb.connect();
    zona.replaceChildren(el("p", { class: "estado ok", role: "status" }, `Conectado a Firebase. Sesión anónima: ${(fb.getUid() || "").slice(0, 6)}…`));
  } catch (err) {
    console.error("[Fiesta Party] Conexión fallida:", err);
    const { codigo, titulo, ayuda } = explicarError(err);
    const reintentar = el("button", { class: "btn sec", type: "button" }, "Reintentar");
    reintentar.addEventListener("click", () => probarConexion(zona));
    zona.replaceChildren(el("div", { class: "estado error", role: "alert" },
      el("strong", {}, titulo), el("p", {}, ayuda), reintentar,
      el("details", {}, el("summary", {}, "Detalles técnicos"), el("code", {}, `${codigo}${err && err.detail ? ": " + err.detail : ""}`))));
  }
}
