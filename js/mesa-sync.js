import { pantalla } from "./mesa.js?v=19.9.0";

// La base privada permite recuperar el mazo y los dibujos al cambiar de anfitrión.
// Un trazo nuevo nunca necesita reenviar los cuadros de los turnos anteriores.
export function paquete(j, s, previo) {
  const { deck, ids, names, galeria, ...dinamico } = s;
  const cambios = { motor: JSON.stringify(dinamico), rev: s.rev };
  // En salas antiguas la galería estaba en motor. Se traslada en la primera jugada.
  if (!previo?.base || (galeria && (s.phase === "listo" || s.phase === "fin" ||
      previo.motor?.includes('"galeria":')))) {
    cambios.base = JSON.stringify({ deck, ids, names, galeria });
  }
  if (s.chat && (previo?.dibujo?.inicio !== s.chat.inicio || previo.dibujo.fin !== s.end))
    cambios.dibujo = { inicio: s.chat.inicio, fin: s.end };
  else if (!s.chat && previo?.dibujo) cambios.dibujo = null;
  if (previo?.turn !== ids[s.i]) cambios.turn = ids[s.i];
  if (previo?.pedido) cambios.pedido = null;
  if (previo?.errores) cambios.errores = null;
  if (previo?.alarma) cambios.alarma = null;
  if (!previo) cambios.vistas = {};
  // Los espectadores de un turno comparten exactamente la misma vista.
  const espectador = JSON.stringify({ ...pantalla(j, s, -1), rev: null });
  for (const [i, uid] of ids.entries()) {
    const vista = i === s.i ? JSON.stringify(pantalla(j, s, i)) : espectador;
    if (!previo) cambios.vistas[uid] = vista;
    else if (previo.vistas?.[uid] !== vista) cambios["vistas/" + uid] = vista;
  }
  return cambios;
}
export function lectorMesa() {
  let ultima, base;
  return ({ base: cadena, motor }) => {
    if (cadena !== ultima) {
      base = cadena ? JSON.parse(cadena) : null;
      ultima = cadena;
    }
    // Una sala abierta antes de la actualización aún incluye el mazo en motor.
    return { ...base, ...JSON.parse(motor) };
  };
}
