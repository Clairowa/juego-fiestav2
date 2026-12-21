export const rarezas = ["Común", "Épica", "Legendaria"];
export function repartir(ids, total, azar = Math.random) {
  const elegir = (n) => Math.floor(azar() * n);
  const plan = Object.fromEntries(ids.map((id) => [id, {}]));
  let bolsa = [];
  if (ids.length < 2) return plan;
  for (let r = total === 2 ? 2 : 2 + elegir(2); r <= total; ) {
    const cantidad = ids.length >= 6 ? 2 : 1;
    const usados = new Set(),
      base = elegir(4);
    let salto = 2 + elegir(4);
    for (let k = 0; k < cantidad; k++) {
      if (!bolsa.length) bolsa = ids.slice();
      const opciones = bolsa.filter((id) => !usados.has(id));
      const id = opciones[elegir(opciones.length)];
      bolsa.splice(bolsa.indexOf(id), 1);
      usados.add(id);
      const p = azar(),
        tipo = p < 0.6 ? 0 : p < 0.9 ? 1 : 2;
      const fin = Math.min(total, r + tipo + 1);
      plan[id]["m" + r] = [r, fin, tipo, (base + k) % 4, elegir(3)].join("-");
      salto = Math.max(salto, tipo + 2);
    }
    r += salto;
  }
  return plan;
}
export function leer(codigo, datos, nivel) {
  if (!/^\d{1,3}-\d{1,3}-[012]-[0-3]-[012]$/.test(codigo)) return;
  const [inicio, fin, tipo, i, j] = codigo.split("-").map(Number);
  const fila = datos.niveles[nivel - 1]?.[tipo];
  if (!fila) return;
  return {
    inicio,
    fin,
    tipo,
    rareza: rarezas[tipo],
    reto: fila.retos[i],
    poder: fila.poderes[j],
    codigo,
  };
}

// Una sola decisión para todo el grupo. En línea el anfitrión guarda también
// las agendas vacías para que una reconexión no recupere misiones anteriores.
export function planDePartida(ids, total, azar = Math.random) {
  if (total >= 2 && ids.length >= 2 && azar() < 0.4)
    return repartir(ids, total, azar);
  return Object.fromEntries(ids.map(id => [id, {}]));
}

// El mismo transporte sobrevive a Atrás y Adelante. Una revancha cambia la
// semilla y recibe su propio reparto. Nada de esto se escribe en el celular.
const locales = new WeakMap();
export function repartoLocal(transporte, semilla, ids, total, azar = Math.random) {
  const anterior = locales.get(transporte);
  if (anterior && anterior.semilla === semilla) return anterior;
  const reparto = {
    semilla, plan:planDePartida(ids, total, azar),
    ronda:0, cola:[], jugadas:[], leidas:{}
  };
  locales.set(transporte, reparto);
  return reparto;
}

// Las cartas, los beneficios de eventos y la guía leen el mismo archivo.
let carga;
export function cargarCartas() {
  if (!carga) {
    carga = fetch("data/content/ruleta.json?v=19.8.0")
      .then(res => {
        if (!res.ok) throw Error("No se pudieron cargar las cartas");
        return res.json();
      })
      .catch(error => { carga = null; throw error; });
  }
  return carga;
}
