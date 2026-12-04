// Estado compartido de la app (Etapa 2): perfil del jugador y su guardado en localStorage.
const CLAVE = "fiestaParty.perfil";

export const estado = { perfil: null, guardadoOk: true, modalidad: null, salaPendiente: null, local: null }; // modalidad: "online" | "local" | null; local: { jugadores, turnos, modo } en un solo celular

export function cargarPerfil() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (crudo) {
      const p = JSON.parse(crudo);
      if (p && p.v === 1 && typeof p.nombre === "string" && p.personaje && typeof p.personaje === "object") {
        estado.perfil = { nombre: p.nombre, personaje: p.personaje };
      }
    }
  } catch { /* datos dañados o almacenamiento bloqueado: se empieza de cero */ }
  return estado.perfil;
}

export function guardarPerfil(perfil) {
  estado.perfil = perfil;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ v: 1, ...perfil }));
    estado.guardadoOk = true;
  } catch {
    estado.guardadoOk = false; // modo privado o almacenamiento bloqueado: se juega igual, pero no se recuerda
  }
  return estado.guardadoOk;
}

/* ---------- sala actual (para "Volver a tu sala" tras recargar o salir de la pantalla) ---------- */
const CLAVE_SALA = "fiestaParty.sala";
export function salaGuardada() {
  try { const c = localStorage.getItem(CLAVE_SALA); return c && /^[A-Z]{4}$/.test(c) ? c : null; } catch { return null; }
}
export function guardarSala(codigo) { try { localStorage.setItem(CLAVE_SALA, codigo); } catch { /* sin almacenamiento: se juega igual */ } }
export function olvidarSala() { try { localStorage.removeItem(CLAVE_SALA); } catch { /* nada que borrar */ } }

/* ---------- un solo celular: lista de jugadores de la última vez ---------- */
const CLAVE_LISTA = "fiestaParty.jugadoresLocales";
export function cargarListaLocal() {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE_LISTA));
    return c && c.v === 1 && Array.isArray(c.jugadores) ? c.jugadores : null;
  } catch { return null; }
}
export function guardarListaLocal(jugadores) {
  try { localStorage.setItem(CLAVE_LISTA, JSON.stringify({ v: 1, jugadores: jugadores.map(j => ({ nombre: j.nombre, personaje: j.personaje })) })); }
  catch { /* sin almacenamiento: se juega igual */ }
}
