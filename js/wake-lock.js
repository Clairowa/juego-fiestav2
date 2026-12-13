// Mantiene la pantalla del anfitrión despierta mientras su pestaña está visible.
// La API es opcional: nunca bloquea el juego si el navegador no la permite.
export function crearPantallaActiva(notificar = () => {}) {
  let activa = false, lock = null, solicitando = false, cerrada = false;
  const api = globalThis.navigator?.wakeLock;
  const doc = globalThis.document;
  const liberar = () => {
    const anterior = lock;
    lock = null;
    if (anterior && !anterior.released) Promise.resolve(anterior.release()).catch(() => {});
  };
  async function pedir() {
    if (cerrada || !activa || solicitando || lock || doc?.visibilityState === 'hidden') return;
    if (!api?.request) { notificar('no-disponible'); return; }
    solicitando = true;
    try {
      const nuevo = await api.request('screen');
      if (cerrada || !activa || doc?.visibilityState === 'hidden') {
        await nuevo.release();
        return;
      }
      lock = nuevo;
      notificar('activa');
      nuevo.addEventListener('release', () => {
        if (lock !== nuevo) return;
        lock = null;
        if (activa && !cerrada) notificar('liberada');
      }, { once: true });
    } catch { if (activa && !cerrada) notificar('no-disponible'); }
    finally { solicitando = false; }
  }
  function visibilidad() {
    if (!activa || cerrada) return;
    if (doc?.visibilityState === 'hidden') { liberar(); notificar('liberada'); }
    else pedir();
  }
  doc?.addEventListener?.('visibilitychange', visibilidad);
  return {
    actualizar(esHost) {
      if (activa === Boolean(esHost)) return;
      activa = Boolean(esHost);
      if (activa) { notificar('solicitando'); pedir(); }
      else { liberar(); notificar('inactiva'); }
    },
    pedir,
    cerrar() {
      cerrada = true;
      activa = false;
      liberar();
      doc?.removeEventListener?.('visibilitychange', visibilidad);
    }
  };
}
