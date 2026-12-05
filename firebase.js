// Conexión a Firebase (Etapa 1.5): inicialización, sesión anónima y comprobación de conexión.
// Cada fallo se convierte en un ConnectionError con un código que la pantalla sabe explicar.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "../config.js";

export const TIMEOUT_MS = 10000;
const REQUERIDOS = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];

export class ConnectionError extends Error {
  constructor(code, detail = "") {
    super(detail || code);
    this.name = "ConnectionError";
    this.code = code;
    this.detail = detail;
  }
}

let app = null, auth = null, db = null, stopWatch = null;

export const getDb = () => db;
export const getUid = () => auth?.currentUser?.uid ?? null;

function camposPendientes(cfg) {
  return REQUERIDOS.filter(k => !cfg?.[k] || String(cfg[k]).includes("PEGA_AQUI"));
}

function conTiempoLimite(promesa, ms, codigo) {
  let t;
  const limite = new Promise((_, rechazar) => { t = setTimeout(() => rechazar(new ConnectionError(codigo)), ms); });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(t));
}

function traducirErrorAuth(err) {
  const c = err?.code || "";
  if (["auth/operation-not-allowed", "auth/admin-restricted-operation", "auth/configuration-not-found"].includes(c))
    return new ConnectionError("auth-desactivada", c);
  if (c === "auth/network-request-failed") return new ConnectionError("red", c);
  if (c === "auth/invalid-api-key" || c.startsWith("auth/api-key-not-valid")) return new ConnectionError("api-key", c);
  return new ConnectionError("desconocido", c || err?.message);
}

function esperarBaseDeDatos(database) {
  stopWatch?.();
  return new Promise(resolver => {
    let listo = false;
    const dejar = onValue(ref(database, ".info/connected"), snap => {
      if (snap.val() === true && !listo) { listo = true; resolver(); queueMicrotask(() => dejar()); }
    });
    stopWatch = dejar;
  });
}

export async function connect({ timeoutMs = TIMEOUT_MS } = {}) {
  const pendientes = camposPendientes(firebaseConfig);
  if (pendientes.length) throw new ConnectionError("config-incompleta", pendientes.join(", "));
  if (!/^https:\/\/.+\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(firebaseConfig.databaseURL))
    throw new ConnectionError("database-url", firebaseConfig.databaseURL);

  try {
    app = app ?? initializeApp(firebaseConfig);
    auth = auth ?? getAuth(app);
    db = db ?? getDatabase(app);
  } catch (err) {
    throw new ConnectionError("desconocido", err?.message);
  }

  try {
    await conTiempoLimite(signInAnonymously(auth), timeoutMs, "timeout-auth");
  } catch (err) {
    throw err instanceof ConnectionError ? err : traducirErrorAuth(err);
  }

  await conTiempoLimite(esperarBaseDeDatos(db), timeoutMs, "timeout-bd");
  return { uid: getUid() };
}
