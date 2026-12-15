// Diagnóstico voluntario en el navegador. No envía datos ni cambia la partida.
export async function medir() {
  const bateria = await navigator.getBattery?.().catch(() => null);
  const nivel = bateria?.level;
  let conectado = bateria?.charging;
  const cambio = () => { conectado ||= bateria.charging; };
  bateria?.addEventListener("chargingchange", cambio);
  const inicio = performance.now();
  const tipos = PerformanceObserver.supportedEntryTypes;
  let tareas = 0, peor = 0, bytes = 0, sinMedir = 0;
  function contar(entradas) {
    for (const e of entradas) {
      if (e.entryType === "longtask") {
        tareas++;
        peor = Math.max(peor, e.duration);
      } else if (e.entryType === "resource") {
        if (e.transferSize) bytes += e.transferSize;
        else sinMedir++;
      }
    }
  }
  const observador = new PerformanceObserver(lista => contar(lista.getEntries()));
  observador.observe({entryTypes: ["resource", "longtask"].filter(t => tipos.includes(t))});
  return function finalizar() {
    contar(observador.takeRecords());
    observador.disconnect();
    bateria?.removeEventListener("chargingchange", cambio);
    return {
      segundos: Math.round((performance.now() - inicio) / 1000),
      bytesHTTPVisibles: bytes,
      recursosEnCacheOSinMedicion: sinMedir,
      tareasLargas: tipos.includes("longtask") ? tareas : null,
      tareaMayorMs: tipos.includes("longtask") ? Math.round(peor) : null,
      bateriaPuntosConsumidos: bateria && !conectado ? Math.round((nivel - bateria.level) * 100) : null,
    };
  };
}
