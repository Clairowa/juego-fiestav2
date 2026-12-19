import {
  ref,
  onValue,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getDb } from "./firebase.js?v=18.4.1";

// Firebase actualiza esta estimación al reconectar, sin escribir en la sala.
export function observarDesfase(aplicar, error) {
  return onValue(
    ref(getDb(), ".info/serverTimeOffset"),
    (snap) => {
      const ms = snap.val();
      aplicar(Number.isFinite(ms) ? ms : 0);
    },
    error,
  );
}
export function leerDesfase() {
  return new Promise((resolve, reject) => {
    let off;
    const fin = (fn, valor) => {
      clearTimeout(timer);
      queueMicrotask(() => off?.());
      fn(valor);
    };
    const timer = setTimeout(
      () =>
        fin(reject, new Error("No se pudo sincronizar el reloj de la sala.")),
      10000,
    );
    try {
      off = observarDesfase(
        (ms) => fin(resolve, ms),
        (err) => fin(reject, err),
      );
    } catch (e) {
      fin(reject, e);
    }
  });
}
