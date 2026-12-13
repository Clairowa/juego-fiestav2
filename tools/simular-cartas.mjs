import assert from 'node:assert/strict';
import {createGame,deckFor} from '../games/fiesta-cards.js?v=12.3.0';
const rounds=Number(process.argv[2]||2800);
if(!Number.isInteger(rounds)||rounds<1||rounds>50000)throw Error('Cantidad de partidas inválida');
function rngFor(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;}}
let longest=0,sum=0,wheels=0;
for(let i=0;i<rounds;i++){
  const mode=i%2?'normal':'fiesta', count=2+Math.floor(i/2)%7;
  const rng=rngFor(i+1),g=createGame(mode,Array.from({length:count},(_,k)=>'J'+k),rng);
  const expected=new Set(deckFor(mode).map(c=>c.id));
  let turns=0;
  while(g.s.phase!=='over'&&turns<3500){
    if(g.s.phase==='roulette')wheels++;
    assert(g.auto(),'Acción atascada, semilla '+(i+1)+' fase '+g.s.phase);
    ++turns;
    const cards=[...g.s.deck,...g.s.discard,g.s.top,...g.s.players.flatMap(p=>p.hand)];
    assert.equal(cards.length,expected.size,'Pérdida de cartas, semilla '+(i+1));
    const ids=new Set(cards.map(c=>c.id));
    assert.equal(ids.size,expected.size,'Carta duplicada, semilla '+(i+1));
    assert([...ids].every(id=>expected.has(id)),'Carta ajena al mazo');
  }
  assert.equal(g.s.phase,'over','Partida no finalizada, semilla '+(i+1));
  assert(g.s.winners.length>0);
  longest=Math.max(longest,turns);sum+=turns;
}
console.log(JSON.stringify({partidas:rounds,acciones:sum,maxAcciones:longest,ruletas:wheels,resultado:'Todas finalizaron; 80 cartas conservadas en cada acción.'},null,2));
