// Modelo autoritativo. La baraja y las elecciones aún abiertas se quedan con el anfitrión.
export const GAME = "fiesta-cards";
const indices = (s) => s.people.map((_, i) => i);
export const vivos = (s) => indices(s).filter((i) => s.hp[i] > 0);
const pick = (a, r) => a[Math.floor(r() * a.length)];
export function mazo(datos, modo, dinamismo, r = Math.random) {
  const extra = modo === "normal" ? [] : datos[modo];
  const cartas = [
    ...datos.normal,
    ...extra,
    ...(dinamismo ? datos.fisicas.map((t) => ["fisica", t]) : []),
  ];
  for (let i = 0; i < 4; i++)
    cartas.push(["pulso"], ["intruso"], ["memoria"], ["ruleta"]);
  cartas.push(["vida"], ["vida"], ["escudo"], ["escudo"]);
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  return cartas;
}
function fase(m, tipo, ahora, ms) {
  m.state.phase = tipo;
  m.state.seq++;
  m.deadline = ahora + ms;
  m.answers = {};
  m.state.ready = [];
}
export function nueva(
  mode,
  players,
  now,
  match,
  datos,
  dinamismo = false,
  r = Math.random,
) {
  if (
    !["normal", "fiesta", "adultos"].includes(mode) ||
    players.length < 2 ||
    players.length > 8
  )
    throw Error("Configuración inválida");
  const state = {
    people: players.map(({ uid, name, character }) => ({
      uid,
      name,
      character,
    })),
    mode,
    dinamismo,
    turn: 0,
    seq: 0,
    n: 0,
    hp: players.map(() => 3),
    shield: players.map(() => false),
    wins: players.map(() => 0),
    revived: [],
    duel: false,
    fast: null,
    firstGhost: null,
    blocks: players.map(() => 0),
  };
  const m = {
    match,
    rev: 0,
    state,
    deck: mazo(datos, mode, dinamismo, r).filter(
      (c) => players.length > 2 || c[0] !== "voto",
    ),
    end: now + 480000,
  };
  fase(
    m,
    mode === "adultos" ? "consent" : "draw",
    now,
    mode === "adultos" ? 30000 : 7000,
  );
  return m;
}
function siguiente(m, now, r) {
  const s = m.state,
    a = vivos(s);
  if (s.winner != null) {
    fase(m, "over", now, 0);
    return;
  }
  if (
    !s.duel &&
    ((a.length === 2 && (s.people.length > 2 || Math.min(...s.hp) <= 1)) ||
      !m.deck.length ||
      s.n >= 32 ||
      now >= m.end)
  ) {
    s.duel = true;
    const ranked = a.sort((i, j) => s.hp[j] - s.hp[i]);
    const primero = pick(
      ranked.filter((i) => s.hp[i] === s.hp[ranked[0]]),
      r,
    );
    const resto = ranked.filter((i) => i !== primero);
    s.finalists = [
      primero,
      pick(
        resto.filter((i) => s.hp[i] === s.hp[resto[0]]),
        r,
      ),
    ];
  }
  const activos = s.duel ? s.finalists : a;
  s.turn = indices(s)
    .map((_, i) => (s.turn + i + 1) % s.hp.length)
    .find((i) => activos.includes(i));
  fase(m, "draw", now, s.duel ? 3500 : 7000);
}
function sacar(m, now, r) {
  const s = m.state;
  s.n++;
  // Con dos jugadores los votos cruzados siempre empatarían.

  const [tipo, text, a, b, key] = s.duel
    ? [["intruso"], ["pulso"], ["memoria"]][s.wins.reduce((x, y) => x + y, 0)]
    : m.deck.pop();
  s.card = { tipo, text: text || "", options: a ? [a, b] : [] };
  m.key = key ?? null;
  s.start = now + 850;
  if (tipo === "intruso") {
    const [x, y] = pick(
      [
        ["😄", "😅"],
        ["😈", "👿"],
        ["😐", "😑"],
        ["🐱", "🐯"],
        ["🌝", "🌚"],
      ],
      r,
    );
    s.card.options = Array(12).fill(x);
    m.key = Math.floor(r() * 12);
    s.card.options[m.key] = y;
  }
  if (tipo === "memoria") {
    m.key = Math.floor(r() * 900) + 100;
    s.card.code = String(m.key);
    s.start += 2100;
  }
  if (tipo === "pulso") s.card.goal = pick([3, 4, 5], r);
  if (tipo === "ruleta") m.key = pick(vivos(s), r);
  fase(
    m,
    "play",
    now,
    { vida: 1800, escudo: 1800, ruleta: 3600, fisica: 15000 }[tipo] || 11500,
  );
}
export function participantes(s) {
  const t = s.card.tipo;
  if (s.duel) return s.finalists;
  if (["ruleta", "vida", "escudo"].includes(t)) return [];
  if (t === "fisica") return [s.turn];
  return ["ab", "voto"].includes(t)
    ? indices(s)
    : indices(s).filter((i) => s.hp[i] || !s.revived.includes(i));
}
export function valido(s, i, v) {
  const t = s.card.tipo;
  if (!Number.isInteger(v)) return false;
  if (t === "fisica" || t === "voto")
    return (
      (t === "fisica" && v === -1) || (s.hp[v] > 0 && (t !== "voto" || v !== i))
    );
  if (t === "pulso") return v === 0;
  if (t === "memoria") return v >= 0 && v <= 999;
  return v >= 0 && v < s.card.options.length;
}
function resolver(m, now, r) {
  const s = m.state,
    t = s.card.tipo,
    a = s.duel ? s.finalists : vivos(s),
    resp = m.answers;
  const todos = Object.values(resp);
  let pierde = null,
    nota = "";
  if (t === "vida" || t === "escudo") {
    const i = s.turn;
    if (t === "vida" && s.hp[i] < 3) {
      s.hp[i]++;
      nota = s.people[i].name + " recupera una vida.";
    } else {
      s.shield[i] = true;
      nota = s.people[i].name + " recibe un escudo para la próxima pérdida.";
    }
  } else if (t === "ruleta") pierde = m.key;
  else if (t === "fisica") {
    const v = resp[s.turn]?.v;
    if (v >= 0) pierde = v;
    else nota = "Reto omitido.";
  } else if (t === "voto" || t === "ab") {
    const count = (k) => todos.filter((x) => x.v === k).length;
    if (t === "voto") {
      const max = Math.max(...a.map(count)),
        empate = a.filter((i) => count(i) === max);
      if (empate.length === 1) pierde = empate[0];
      nota = max ? max + (max === 1 ? " voto. " : " votos. ") : "Sin votos. ";
    } else {
      nota = "A " + count(0) + " · B " + count(1) + ". ";
      const min = count(0) < count(1) ? 0 : 1;
      if (count(0) !== count(1))
        pierde =
          pick(
            a.filter((i) => resp[i]?.v === min),
            r,
          ) ?? null;
    }
  } else {
    const score = (i) =>
      !resp[i]
        ? 1e6
        : t === "pulso"
          ? Math.abs(resp[i].ms - s.card.goal * 1000)
          : resp[i].ms + (resp[i].v === m.key ? 0 : 20000);
    if (t === "intruso" || t === "quiz") {
      for (const j of indices(s))
        if (resp[j]?.v === m.key && (!s.fast || resp[j].ms < s.fast.ms))
          s.fast = { id: j, ms: resp[j].ms };
    }
    const peor = Math.max(...a.map(score));
    pierde = pick(
      a.filter((i) => score(i) === peor),
      r,
    );
    if (t === "quiz") nota = s.card.options[m.key] + ". ";
    if (t === "intruso") nota = "Era " + s.card.options[m.key] + ". ";
    if (t === "memoria") nota = "Número " + m.key + ". ";
    if (t === "pulso" && a.some((i) => resp[i]))
      nota = "Mejor margen: " + Math.min(...a.map(score)) + " ms. ";
    const revive = indices(s).find(
      (i) =>
        !s.hp[i] &&
        resp[i] &&
        score(i) < Math.min(...a.map(score)) &&
        score(i) < 12000,
    );
    if (revive != null && !s.duel) {
      s.revived.push(revive);
      s.hp[revive] = 1;
      nota += s.people[revive].name + " revive. ";
    }
  }
  s.lost = null;
  if (s.duel) {
    const win = a.find((i) => i !== pierde);
    s.wins[win]++;
    nota += s.people[win].name + " gana el punto.";
    if (s.wins[win] === 2) s.winner = win;
  } else if (pierde != null) {
    const nombre = s.people[pierde].name;
    if (s.shield[pierde]) {
      s.shield[pierde] = false;
      s.blocks[pierde]++;
      nota += nombre + " usa el escudo.";
    } else {
      s.lost = pierde;
      s.hp[pierde]--;
      if (!s.hp[pierde]) s.firstGhost ??= pierde;
      nota +=
        nombre + (s.hp[pierde] ? " pierde una vida." : " ahora es fantasma.");
    }
  } else if (["voto", "ab"].includes(t)) nota += "Nadie pierde vida.";
  s.note = nota;
  fase(m, "result", now, 3500);
}
export function aplicar(model, uid, cmd, now, r = Math.random) {
  const m = structuredClone(model),
    s = m.state,
    i = s.people.findIndex((p) => p.uid === uid),
    auto = uid === null && cmd.type === "timeout";
  if (
    s.phase === "over" ||
    s.phase === "cancel" ||
    (auto ? now < m.deadline : i < 0 || cmd.seq !== s.seq || now >= m.deadline)
  )
    return null;
  if (s.phase === "consent") {
    if (auto || cmd.type === "decline") fase(m, "cancel", now, 0);
    else if (cmd.type === "accept" && !s.ready.includes(i)) {
      s.ready.push(i);
      if (s.ready.length === s.hp.length) fase(m, "draw", now, 7000);
    } else return null;
  } else if (
    s.phase === "draw" &&
    (auto || (cmd.type === "draw" && s.turn === i))
  )
    sacar(m, now, r);
  else if (s.phase === "play") {
    const grupo = participantes(s);
    if (!auto) {
      if (
        cmd.type !== "answer" ||
        now < s.start ||
        !grupo.includes(i) ||
        m.answers[i] ||
        !valido(s, i, cmd.data)
      )
        return null;
      m.answers[i] = { v: cmd.data, ms: now - s.start };
      s.ready.push(i);
    }
    if (auto || grupo.every((j) => m.answers[j])) resolver(m, now, r);
  } else if (s.phase === "result" && auto) siguiente(m, now, r);
  else return null;
  m.rev++;
  return m;
}
