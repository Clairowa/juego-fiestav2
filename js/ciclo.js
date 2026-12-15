// Un ámbito reemplazable para pantallas que siguen abiertas entre partidas.
export function cicloPartida(padre) {
  let actual;
  function cerrar() {
    const previo = actual;
    actual = undefined;
    previo?.limpiezas.forEach((fn) => fn());
  }
  padre.alSalir(cerrar);
  return {
    cerrar,
    iniciar() {
      cerrar();
      const ciclo = {
        limpiezas: [],
        vigente: () => actual === ciclo && padre.vigente(),
        alSalir(fn) {
          if (ciclo.vigente()) ciclo.limpiezas.push(fn);
          else fn();
        },
      };
      actual = ciclo;
      return ciclo;
    },
  };
}

// Mantiene una sola alarma. Una corrección del reloj puede adelantar o
// retrasar el vencimiento, por eso se comprueba la hora al despertar.
export function alarma(ahora, programar = setTimeout, cancelar = clearTimeout) {
  let id,
    generacion = 0;
  function parar() {
    generacion++;
    if (id !== undefined) cancelar(id);
    id = undefined;
  }
  function hasta(fin, fn) {
    parar();
    const turno = generacion;
    function revisar() {
      if (turno !== generacion) return;
      const ms = fin - ahora();
      if (ms > 0) id = programar(revisar, ms);
      else {
        id = undefined;
        fn();
      }
    }
    id = programar(revisar, Math.max(0, fin - ahora()));
  }
  return { parar, hasta };
}
