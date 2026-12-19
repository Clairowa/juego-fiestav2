// Cada persona juega una vez. En equipos se alternan con igual número de turnos.
export function empezar(s, equipos = false) {
  s.points = Array(equipos ? 2 : s.names.length).fill(0);
  s.round = 0;
  if (equipos) {
    s.teams = [[], []];
    s.names.forEach((_,i)=>s.teams[i%2].push(i));
  }
  s.phase = "listo";
}
export function panel(s) {
  return s.teams ? {tipo:"equipos", equipos:s.teams, valores:s.points, activo:s.round%2}
    : {tipo:"puntos", valores:s.points};
}
export function avanzar(s) {
  s.end = 0;
  s.round++;
  if (s.round >= (s.teams ? s.teams[0].length*2 : s.names.length)) {
    s.phase = "fin";
    s.i = 0;
    return;
  }
  const equipo = s.teams?.[s.round%2];
  s.i = equipo ? equipo[Math.floor(s.round/2)%equipo.length] : s.round;
  s.phase = "listo";
}
export function final(s) {
  const nombres = s.teams ? ["Sol","Luna"] : s.names;
  const mejores = nombres.filter((_,i)=>s.points[i]===Math.max(...s.points));
  return {title:mejores.length===1 ? "¡Ganó "+mejores[0]+"!" : "¡Empate!", panel:panel(s)};
}
export const carta = (s,offset=0)=>s.deck[(s.pos+offset)%s.deck.length].text;
