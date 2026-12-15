export const DIA = 24 * 60 * 60 * 1000;

export function abandonada(sala, ahora) {
  const creada = sala?.meta?.created;
  if (!Number.isSafeInteger(creada) || creada <= 0 || creada > ahora - DIA) return false;
  if (!sala.meta.host || !sala.meta.state) return false;
  if (sala.meta.endsAt != null && (!Number.isFinite(sala.meta.endsAt) || sala.meta.endsAt > ahora - DIA)) return false;
  // Una creación interrumpida puede dejar solo los metadatos.
  if (sala.players == null) return Object.keys(sala).length === 1 && sala.meta.state === "lobby";
  if (typeof sala.players !== "object" || Array.isArray(sala.players)) return false;
  const grupo = Object.values(sala.players);
  return grupo.length > 0 && grupo.every(j =>
    j?.online === false && Number.isSafeInteger(j.joinedAt) && j.joinedAt >= creada &&
    Number.isSafeInteger(j.offlineSince) && j.offlineSince >= j.joinedAt &&
    j.offlineSince <= ahora - DIA);
}

// Leer primero solo las claves y la presencia. La versión completa se pide
// únicamente para candidatas y su ETag protege cualquier cambio concurrente.
export async function limpiar(pedir, { ahora = Date.now(), aplicar = false } = {}) {
  const informe = { revisadas: 0, candidatas: 0, borradas: 0, cambiaron: 0 };
  const claves = await (await pedir("rooms.json?shallow=true")).json();
  for (const codigo of Object.keys(claves ?? {})) {
    if (!/^[A-Z]{4}$/.test(codigo)) continue;
    informe.revisadas++;
    const ruta = "rooms/" + codigo;
    const jugadores = await (await pedir(ruta + "/players.json")).json();
    if (jugadores && Object.values(jugadores).some(j => j?.online !== false ||
        !Number.isSafeInteger(j.offlineSince) || j.offlineSince > ahora - DIA)) continue;
    const lectura = await pedir(ruta + ".json", { headers: { "X-Firebase-ETag": "true" } });
    if (!abandonada(await lectura.json(), ahora)) continue;
    informe.candidatas++;
    if (!aplicar) continue;
    const version = lectura.headers.get("etag");
    if (!version || version === "*") throw Error("Falta la versión de la sala");
    const cambio = await pedir(ruta + ".json", {
      method: "PUT", headers: { "if-match": version, "content-type": "application/json" }, body: "null",
    });
    if (cambio.status === 412) informe.cambiaron++;
    else if (cambio.ok) informe.borradas++;
    else throw Error("No se pudo verificar el borrado");
  }
  return informe;
}

export function cliente(base, token) {
  return async (ruta, opciones = {}) => {
    const url = new URL(ruta, base);
    if (url.origin !== new URL(base).origin) throw Error("Destino inválido");
    const respuesta = await fetch(url, {
      ...opciones, redirect: "error", signal: AbortSignal.timeout(15000),
      headers: { ...opciones.headers, Authorization: "Bearer " + token },
    });
    if (!respuesta.ok && !(opciones.method === "PUT" && respuesta.status === 412))
      throw Error("Error de Realtime Database " + respuesta.status);
    return respuesta;
  };
}
