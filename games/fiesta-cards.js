// Modelo del anfitrión. Solo state se comparte con todos los jugadores.
export const GAME = "fiesta-cards";
export const colores = ["Coral", "Menta", "Sol", "Cielo"];
export const ataques = ["+2", "+4", "+5"];
const valores = ["1","2","3","4","5","6","7","8","bloqueo","giro",...ataques];
const DURACION = 30000;

function mezclar(cartas, azar) {
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  return cartas;
}

export function mazo({copias}, azar = Math.random) {
  const cartas = [];
  for (const valor of valores) {
    const n = copias?.[valor];
    if (!Number.isInteger(n) || n < 1 || n > 6) throw Error("Mazo inválido");
    for (let color = 0; color < colores.length; color++)
      for (let i = 0; i < n; i++) cartas.push({color, valor, id:cartas.length});
  }
  return mezclar(cartas, azar);
}

export function nueva(players, now, match, datos, azar = Math.random) {
  if (players.length < 2 || players.length > 8 ||
      new Set(players.map(j => j.uid)).size !== players.length) throw Error("Grupo inválido");
  const deck = mazo(datos, azar);
  const top = deck.splice(deck.findIndex(c => /^[1-8]$/.test(c.valor)), 1)[0];
  const hands = players.map(() => deck.splice(0, 5));
  const state = {
    people:players.map(({uid,name,character}) => ({uid,name,character})),
    phase:"play", turn:0, seq:0, direction:1, debt:0, top,
    counts:hands.map(h => h.length), handRev:players.map(() => 0),
    message:"¡Arranca la fiesta!", winner:null
  };
  return {match, rev:0, state, deck, hands, discard:[], deadline:now+DURACION};
}

export function jugable(s, carta) {
  if (s.debt) return ataques.includes(carta.valor);
  return carta.color === s.top.color || carta.valor === s.top.valor;
}

function tomar(m, azar) {
  if (!m.deck.length) {
    // Cada ataque se usa una vez. Al reciclarlo conserva color, número e ID.
    const recicladas = m.discard.splice(0).map(c =>
      ataques.includes(c.valor) ? {...c, valor:c.valor.slice(1)} : c);
    m.deck = mezclar(recicladas, azar);
  }
  const carta = m.deck.pop();
  if (carta) m.hands[m.state.turn].push(carta);
  return carta;
}

// Cada acción aceptada publica una sola revisión, incluso si roba varias cartas.
export function aplicar(model, uid, accion, now, azar = Math.random) {
  const actual = model.state;
  if (actual.phase !== "play" || !actual.top) return;
  const i = actual.turn, jugador = actual.people[i], mano = model.hands[i];
  const auto = uid === null && accion.type === "timeout" && now >= model.deadline;
  if (!auto && (uid !== jugador.uid || accion.seq !== actual.seq ||
      accion.match !== model.match || now >= model.deadline)) return;
  const valida = mano.find(c => jugable(actual,c));
  const tipo = auto ? (valida ? "play" : "draw") : accion.type;
  const carta = auto ? valida : mano.find(c => c.id === accion.data);
  if (tipo === "play") {
    if (!carta || !jugable(actual,carta)) return;
  } else if (tipo !== "draw" || (valida && !actual.debt)) return;

  // Las cartas y las manos ajenas permanecen inmutables entre turnos.
  const s = {...actual, counts:actual.counts.slice(), handRev:actual.handRev.slice()};
  const m = {...model, state:s, hands:model.hands.slice(), deck:model.deck.slice(), discard:model.discard.slice()};
  const h = mano.slice();
  m.hands[i] = h;
  const n = s.people.length;
  let pasos = 1;
  if (tipo === "play") {
    m.discard.push(s.top);
    s.top = h.splice(mano.indexOf(carta),1)[0];
    const valor = carta.valor;
    if (ataques.includes(valor)) s.debt += Number(valor);
    if (valor === "bloqueo") pasos = 2;
    if (valor === "giro") {
      s.direction *= -1;
      if (n === 2) pasos = 2;
    }
    s.message = jugador.name + " jugó " + valor + " · " + colores[carta.color];
    if (!h.length) {
      s.phase = "over";
      s.winner = i;
      s.debt = 0;
    }
  } else {
    const deuda = s.debt;
    let robadas = 0, ultima;
    while ((ultima = tomar(m,azar))) {
      robadas++;
      if (deuda ? robadas === deuda : jugable(s,ultima)) break;
    }
    s.debt = 0;
    if (!deuda && ultima) pasos = 0;
    s.message = jugador.name + (robadas ? " robó " + robadas : " pasó · mazo vacío");
    if (deuda > robadas) s.message += " · mazo agotado";
  }
  if (auto) s.message += " · tiempo agotado";
  if (s.phase === "play") s.turn = (i + pasos * s.direction + n) % n;
  s.counts[i] = h.length;
  s.handRev[i] = ++m.rev;
  s.seq++;
  m.deadline = now + DURACION;
  return m;
}

export function retirar(model, uid, now) {
  const i = model.state.people.findIndex(j => j.uid === uid);
  if (i < 0 || model.state.phase !== "play") return;
  const m = structuredClone(model), s = m.state;
  const jugaba = s.turn === i;
  s.message = s.people[i].name + " salió de la sala";
  s.people.splice(i,1);
  s.counts.splice(i,1);
  s.handRev.splice(i,1);
  m.discard.push(...m.hands.splice(i,1)[0]);
  const n = s.people.length;
  if (n < 2) s.phase = "cancel";
  if (jugaba) {
    s.turn = (i + (s.direction < 0 ? -1 : 0) + n) % n;
    m.deadline = now + DURACION;
  } else if (i < s.turn) s.turn--;
  m.rev++;
  s.seq++;
  return m;
}

// El identificador aleatorio del reparto conserva la tirada al reconectar.
// No guardamos quién decidió participar.
const excusas = [
  "Explica tu derrota como si el árbitro te hubiera robado la final.",
  "Culpa a la última carta como si fuera tu ex en un programa de chismes.",
  "Convence al grupo de que perder era parte de tu plan maestro.",
  "Anuncia tu retiro con un discurso de cinco segundos.",
  "Defiende tu jugada más dudosa como si fueras tu propio abogado.",
  "Explica en tono de documental por qué tu mano nunca dejó de crecer."
];
export function finalCards(p, me, nivel) {
  if (p.phase !== "over" || !p.people[me] || !p.people[p.winner] ||
      me === p.winner || ![2,3].includes(nivel)) return null;
  let semilla = 2166136261;
  for (const c of p.match + ":" + p.people[me].uid)
    semilla = Math.imul(semilla ^ c.charCodeAt(0),16777619);
  const valor = semilla >>> 0;
  return {
    numero: 1 + valor % 3,
    excusa: valor % 2 ? excusas[Math.floor(valor / 6) % excusas.length] : null,
    aviso: nivel === 2 ? "Brindis opcional y sin alcohol." : "Solo adultos. Puedes pasar o brindar sin alcohol."
  };
}
