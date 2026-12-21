import { alarma } from "./ciclo.js?v=19.7.1";
// Motor general de juegos (Etapa 6): rondas, reloj, quién respondió y ranking. No sabe de Firebase ni de ningún juego concreto:
// cada modo aporta sus reglas (games/<modo>.js) y cada modalidad su transporte (transport-online.js / transport-local.js).
export const RONDAS_POR_DEFECTO = 10, RONDAS_MAX = 30;
export const rondasMaximas = disponibles => Math.max(1, Math.min(RONDAS_MAX, disponibles));
export const rondasIniciales = disponibles => Math.min(RONDAS_POR_DEFECTO, rondasMaximas(disponibles));
export const limitarRondas = (n, disponibles) => Math.min(rondasMaximas(disponibles), Math.max(1, Math.round(Number(n) || 1)));

// En línea, las claves de votes y meta/q admiten índices del 0 al 99.
export const maxVueltas = jugadores => Math.min(15, Math.floor(100 / Math.max(1, jugadores)));
export const rondaActual = (q, total, grupo = 1) =>
  `Ronda ${1 + Math.floor(q / grupo)} / ${Math.ceil(total / grupo)}`;

// "Ana", "Ana y Beto", "Ana, Beto y Cami"
export function listaNombres(ids, jugadores) {
  const n = ids.map(id => (jugadores.find(j => j.id === id) || {}).name).filter(Boolean);
  return n.length < 2 ? (n[0] || "") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`;
}

// Un corte a mitad de la pregunta no equivale a abstenerse. Solo esperamos a
// quienes estuvieron conectados en esta ronda y siguen perteneciendo a la sala.
export function progresoVotos(respuestas, jugadores, vistos) {
  let total = 0, recibidos = 0, desconectados = 0;
  for (const j of jugadores) {
    if (!j.online) desconectados++;
    if (!j.online && !vistos?.has(j.id)) continue;
    total++;
    if (respuestas?.[j.id] !== undefined) recibidos++;
  }
  return { total, recibidos, desconectados };
}

export function todosRespondieron(respuestas, jugadores, vistos) {
  const { total, recibidos } = progresoVotos(respuestas, jugadores, vistos);
  return total > 0 && recibidos === total;
}

// Un cambio de conexión conserva el orden, los nombres y los retratos normalizados.
export function mismaLista(a,b) {
  return a === b || (a.length === b.length && a.every((j,i) =>
    j.id === b[i].id && j.name === b[i].name &&
    j.personaje?.cuerpo === b[i].personaje?.cuerpo && j.personaje?.color === b[i].personaje?.color));
}

export function admiteVoto(f) {
  return !!f && !f.error && f.fase === "pregunta" &&
    f.respuestas[f.yo] === undefined && f.ahora() < f.finaliza;
}

// historial: [{ q, item, respuestas }]. Suma los votos recibidos en todas las rondas y cuántas rondas ganó cada uno.
export function ranking(juego, historial, jugadores) {
  const acc = Object.fromEntries(jugadores.map(j => [j.id, { id: j.id, votos: 0, rondas: 0 }]));
  const porRonda = historial.map(h => {
    const r = juego.resumir(h.respuestas, jugadores);
    r.filas.forEach(f => { acc[f.id].votos += f.votos; });
    r.ganadores.forEach(id => { acc[id].rondas++; });
    return { item: h.item, resumen: r };
  });
  const orden = jugadores.map(j => j.id);
  const lista = Object.values(acc).sort((a, b) => b.votos - a.votos || b.rondas - a.rondas || orden.indexOf(a.id) - orden.indexOf(b.id));
  return { lista, porRonda };
}

// Reloj de cuenta regresiva sobre una hora de fin (la hora del servidor en línea). Devuelve una función para pararlo.
export function crearReloj({ finaliza, ahora, alTick, alTerminar, cada = 1000, programar, cancelar }) {
  const reloj = alarma(ahora, programar, cancelar);
  let parado = false;
  function paso() {
    const restante = Math.max(0, finaliza - ahora());
    alTick?.(restante);
    if (parado) return;
    if (!restante) return alTerminar?.();
    // Despertar cuando cambie el número visible, incluso al reconectar a mitad de segundo.
    reloj.hasta(finaliza - (Math.ceil(restante / cada) - 1) * cada, paso);
  }
  paso();
  return () => { parado = true; reloj.parar(); };
}

// Reintenta solo la misma ronda, sin escrituras simultáneas ni temporizadores al salir.
export function crearRevelador(revelar, { espera = 3000, programar = setTimeout, cancelar = clearTimeout } = {}) {
  let foto, timer, intento, cerrado = false;
  const vistos = new Set();
  const elegible = f => f && !f.error && f.fase === "pregunta" &&
    (f.ahora() >= f.finaliza || (f.esAnfitrion && todosRespondieron(f.respuestas, f.jugadores, vistos)));
  const limpiar = () => { if (timer != null) cancelar(timer); timer = null; };
  function revisar(f) {
    if (cerrado) return;
    if (foto?.q !== f?.q || foto?.fase !== f?.fase || foto?.finaliza !== f?.finaliza) {
      limpiar();
      intento = null;
      vistos.clear();
    }
    if (f?.fase === "pregunta") {
      for (const j of f.jugadores || []) if (j.online) vistos.add(j.id);
    }
    foto = f;
    if (!elegible(f) || timer != null || intento) return;
    const actual = { q: f.q }; intento = actual;
    Promise.resolve().then(() => {
      if (!cerrado && intento === actual && foto.q === actual.q && elegible(foto)) return revelar(actual.q);
    }).catch(() => {}).finally(() => {
      if (cerrado || intento !== actual) return;
      intento = null;
      if (foto?.q === actual.q && elegible(foto)) timer = programar(() => { timer = null; revisar(foto); }, espera);
    });
  }
  return {
    revisar,
    progreso: () => progresoVotos(foto?.respuestas, foto?.jugadores || [], vistos),
    detener() { cerrado = true; limpiar(); intento = null; foto = null; vistos.clear(); }
  };
}
