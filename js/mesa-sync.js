import { pantalla } from "./mesa.js?v=15.0.0";

// El mazo y los participantes solo se publican al abrir la partida.
// Son privados del anfitrión y se recuperan juntos cuando cambia el mando.
export function paquete(j, s, previo) {
  const { deck, ids, names, ...dinamico } = s;
  const cambios = { motor: JSON.stringify(dinamico), rev: s.rev };
  if (!previo?.base) cambios.base = JSON.stringify({ deck, ids, names });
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
