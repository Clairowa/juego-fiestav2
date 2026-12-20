import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {nueva, aplicar, jugable, mazo} from "../games/fiesta-cards.js?v=19.4.0";
const datos = JSON.parse(readFileSync(new URL("../data/content/fiesta-cards/mazo.json",import.meta.url)));
const partidas = Number(process.argv[2] || 2800);
let seed = 746, acciones = 0, max = 0;
const azar = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
const total = mazo(datos, azar).length;
const porGrupo = new Map();
for (let k=0; k<partidas; k++) {
  const jugadores = Array.from({length:2+k%7},(_,i)=>({uid:"j"+i,name:"J"+i}));
  let m = nueva(jugadores,0,"test",datos,azar);
  while (m.state.phase==="play") {
    const s = m.state, i=s.turn, validas=m.hands[i].filter(c=>jugable(s,c));
    const carta=validas[Math.floor(azar()*validas.length)];
    const auto=azar()<.12;
    m=auto ? aplicar(m,null,{type:"timeout"},m.deadline,azar) :
      aplicar(m,jugadores[i].uid,{match:m.match,seq:s.seq,type:carta?"play":"draw",data:carta?.id},m.deadline-1,azar);
    assert.ok(m && m.rev === s.seq+1 && m.rev < 2000, "Partida "+k);
    assert.equal(m.state.counts[i], m.hands[i].length);
    assert.equal(m.deck.length+m.discard.length+1+m.state.counts.reduce((a,b)=>a+b),total);
    acciones++;
  }
  assert.equal(m.hands[m.state.winner].length,0);
  assert.equal(new Set([...m.deck,...m.discard,m.state.top,...m.hands.flat()].map(c=>c.id)).size,total);
  const n = jugadores.length;
  if (!porGrupo.has(n)) porGrupo.set(n,[]);
  porGrupo.get(n).push(m.rev);
  max=Math.max(max,m.rev);
}
console.log({partidas,acciones,max});
// Las acciones no equivalen a minutos. Usar la misma semilla al comparar mazos.
console.table([...porGrupo].map(([jugadores,serie])=>{
  serie.sort((a,b)=>a-b);
  const percentil=p=>serie[Math.ceil(p*serie.length)-1];
  return {jugadores,partidas:serie.length,mediana:percentil(.5),p90:percentil(.90),max:serie.at(-1)};
}));
