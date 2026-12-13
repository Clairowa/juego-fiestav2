export const FAMILIAS=[{id:'rayo',nombre:'RAYOS',sim:'ϟ',color:'#ffd24b'},{id:'luna',nombre:'LUNAS',sim:'☾',color:'#70e3f7'},{id:'llama',nombre:'LLAMAS',sim:'♠',color:'#ff80ad'},{id:'estrella',nombre:'ESTRELLAS',sim:'★',color:'#b49aff'}];
export const SPECS={
 'te-toca':['¡TE TOCA!','🎯','ataque','Elige a una persona. El dado decide el efecto.'],
 'todos':['¡TODOS!','✹','ataque','El dado afecta a toda la mesa, incluido quien juega.'],
 'ruleta':['RULETA','◉','ataque','El azar elige a alguien de la mesa.'],
 'elige-dos':['ELIGE A DOS','Ⅱ','ataque','Selecciona hasta dos rivales.'],
 'mala-suerte':['MALA SUERTE','☠','ataque','El efecto se vuelve contra ti.'],
 'duelo':['MANO A MANO','⚔','ataque','Piedra, papel o tijera con un rival.'],
 'escudo':['ESCUDO','⬡','defensa','Bloquea un ataque contra ti.'],
 'rebote':['REBOTE','↶','defensa','Devuelve un ataque a quien lo lanzó.'],
 'salvavidas':['SALVAVIDAS','♥','defensa','Protege a una persona, incluso a ti.'],
 'regalo':['REGALO','🎁','accion','Entrega una de tus cartas a un rival.'],
 'doble':['DOBLE JUGADA','Ⅱ','accion','Puedes jugar hasta dos cartas normales válidas.'],
 'manos':['MANOS LOCAS','⇄','accion','Todos intercambian una carta al azar.'],
 'robo':['ROBO SORPRESA','✦','accion','Roba una carta y juega una normal válida si quieres.'],
 'cambio':['CAMBIO DE SUERTE','↔','accion','Intercambia una carta al azar con un rival.'],
 'comodin':['COMODÍN','✧','accion','Elige la familia activa de la pila.'],
 'pregunta':['PREGUNTA EXPRESS','?','accion','Aparece un dilema que el grupo puede comentar.']
};
export const FILTROS={ataque:'#ff80ad',defensa:'#a5efb0',accion:'#70e3f7'};
export const cardLabel=c=>c.kind==='normal'?FAMILIAS.find(f=>f.id===c.family).nombre+' '+c.rank:SPECS[c.type][0];
export function deckFor(mode){
 let cs=[],id=0;const add=(x,n)=>{for(let i=0;i<n;i++)cs.push({id:'c'+(++id),...x})};
 // 32 normales de 1 a 8 en Fiesta. Normal añade 16 copias de valores impares.
 for(const f of FAMILIAS)for(let v=1;v<=8;v++)add({kind:'normal',family:f.id,rank:v},mode==='normal'&&v%2?2:1);
 for(const [t,v] of Object.entries(SPECS)){
  let n=v[2]==='ataque'?(mode==='fiesta'?4:2):v[2]==='defensa'?(mode==='fiesta'?4:t==='salvavidas'?2:3):['comodin','pregunta'].includes(t)?1:2;
  add({kind:v[2],type:t},n);
 }
 return cs;
}
// Shared rules: the engine and the private-hand UI use the same predicates.
export const esCompatible = (state, carta) =>
  carta?.kind === 'normal' && (carta.family === state.family || Math.abs(carta.rank - state.top.rank) === 1);

export function puedeJugar(state, hand, player, carta) {
  if (!carta || state.turn !== player || !['turn', 'extra'].includes(state.phase)) return false;
  if (carta.kind === 'normal') return esCompatible(state, carta);
  if (state.phase === 'extra') return false;
  return !['regalo', 'manos', 'cambio'].includes(carta.type) || hand.length >= 2;
}
export function puedeDefender(state, player, carta) {
  const event = state.pending;
  return state.phase === 'defense' && !!event && carta.kind === 'defensa'
    && (player === event.target || carta.type === 'salvavidas')
    && !(carta.type === 'rebote' && (event.reflected || event.source === event.target));
}

export function createGame(mode='fiesta',names=['Tú','Valeria','Diego','Luis'],rng=Math.random,snapshot=null){
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const s=snapshot||{mode,deck:shuffle(deckFor(mode)),discard:[],top:null,family:null,players:names.map(name=>({name,hand:[],shots:0,marks:0})),turn:0,phase:'turn',pending:null,selected:null,extra:0,logs:[],winners:[],round:1,seq:0,quiet:0};
 const pick=a=>a[Math.floor(rng()*a.length)];
 const log=t=>{s.logs.unshift(t);s.logs=s.logs.slice(0,35)};
 const draw=(p,n=1)=>{let added=[];for(let i=0;i<n;i++){if(!s.deck.length){s.deck=shuffle(s.discard.splice(0))}if(!s.deck.length)break;let c=s.deck.pop();s.players[p].hand.push(c);added.push(c)}return added};
 if(!snapshot){const first=s.deck.findIndex(c=>c.kind==='normal');s.top=s.deck.splice(first,1)[0];s.family=s.top.family;
 for(let i=0;i<names.length;i++)draw(i,5);
 log('¡Empieza la partida! Juega una carta compatible.');}
 const rivals=p=>s.players.map((_,i)=>i).filter(i=>i!==p);
 const card=(p,id)=>s.players[p].hand.find(c=>c.id===id);
 const remove=(p,id)=>{let i=s.players[p].hand.findIndex(c=>c.id===id);if(i<0)return null;return s.players[p].hand.splice(i,1)[0]};
 const compatible = c => esCompatible(s, c);
 const legal = c => puedeJugar(s, s.players[s.turn].hand, s.turn, c);
 const phase=(p,pending=null)=>{s.phase=p;s.pending=pending;s.seq++};
 function end(){
  s.selected=null;s.extra=0;const wins=s.players.map((p,i)=>p.hand.length?null:i).filter(i=>i!==null);
  if(wins.length){s.winners=wins;phase('over');log(wins.map(i=>s.players[i].name).join(' y ')+' ganó la partida.');return}
  if(s.quiet>=s.players.length*2){const min=Math.min(...s.players.map(p=>p.hand.length));s.winners=s.players.map((p,i)=>p.hand.length===min?i:null).filter(i=>i!==null);phase('over');log('Mesa bloqueada: gana quien conserva menos cartas.');return}
  s.turn=(s.turn+1)%s.players.length;if(!s.turn)s.round++;phase('turn');
 }
 function normal(id){let c=remove(s.turn,id);s.discard.push(s.top);s.top=c;s.family=c.family;s.quiet=0;log(s.players[s.turn].name+' jugó '+cardLabel(c)+'.');if(s.phase==='extra'&&--s.extra>0&&s.players[s.turn].hand.some(compatible)){phase('extra');return}end()}
 function attack(targets,source=s.turn){const n=1+Math.floor(rng()*(s.mode==='fiesta'?3:2));const uniq=[...new Set(targets)];log((s.mode==='fiesta'?'Dado: '+n+' ficha(s) de shot.':'Efecto: '+n+' carta(s) a robar.'));nextAttack({queue:uniq,source,n,reflected:false})}
 function nextAttack(p){if(!p.queue.length){end();return}const target=p.queue.shift();phase('defense',{...p,target})}
 function hit(target,n){const p=s.players[target];if(s.mode==='normal'){let a=draw(target,n);log(p.name+' roba '+a.length+' carta(s).')}else{p.shots+=n;p.marks+=n;let penalty=Math.floor(p.marks/3);p.marks%=3;let a=draw(target,penalty);log(p.name+' recibe '+n+' ficha(s) virtual(es)'+(a.length?' y roba '+a.length+' carta(s).':'.'))}}
 function defenses(p) {
  return s.players[p].hand.filter(c => puedeDefender(s, p, c));
 }
 function defend(p,id=null){if(s.phase!=='defense')return false;const e=s.pending;if(id===null){if(p!==e.target)return false;hit(e.target,e.n);nextAttack(e);return true}const c=defenses(p).find(c=>c.id===id);if(!c)return false;remove(p,id);s.discard.push(c);s.quiet=0;log(s.players[p].name+' activó '+SPECS[c.type][0]+'.');if(c.type==='rebote'){hit(e.source,e.n);log('Rebote resuelto, sin encadenar más defensas.')}nextAttack(e);return true}
 function duelBoth(a,b){if(s.phase!=='duel')return false;const options=['piedra','papel','tijera'];if(!options.includes(a)||!options.includes(b))return false;const target=s.pending.target;log('Duelo: '+s.players[s.turn].name+' '+a+' · '+s.players[target].name+' '+b+'.');if(a===b){log('Empate: nadie recibe efecto.');end()}else{const loser=(options.indexOf(a)-options.indexOf(b)+3)%3===1?target:s.turn;attack([loser],s.turn)}return true}
 function duel(target,choice='piedra'){if(s.phase!=='duel')return false;const options=['piedra','papel','tijera'];return duelBoth(s.turn===0?choice:pick(options),target===0?choice:pick(options))}
 function play(id){const p=s.turn,c=card(p,id);if(!legal(c))return false;if(c.kind==='normal'){normal(id);return true}remove(p,id);s.discard.push(c);s.quiet=0;log(s.players[p].name+' jugó '+SPECS[c.type][0]+'.');if(c.kind==='defensa'){log('Defensa descartada en tu turno.');end();return true}
 switch(c.type){
  case 'te-toca':case 'elige-dos':case 'duelo':case 'regalo':case 'cambio':phase('target',{type:c.type,targets:[],max:c.type==='elige-dos'?Math.min(2,rivals(p).length):1});break;
  case 'todos':attack(s.players.map((_,i)=>i));break;
  case 'ruleta': {
   const target = pick(s.players.map((_, i) => i));
   phase('roulette', { target });
   break;
  }
  case 'mala-suerte':attack([p]);break;
  case 'doble':s.extra=2;s.players[p].hand.some(compatible)?phase('extra'):end();break;
  case 'robo':draw(p);s.extra=1;s.players[p].hand.some(compatible)?phase('extra'):end();break;
  case 'manos':{const parcel=s.players.map((x,i)=>x.hand.length?remove(i,pick(x.hand).id):null);parcel.forEach((c,i)=>{if(c)s.players[(i+1)%s.players.length].hand.push(c)});log('Todos pasan una carta al azar.');end();break}
  case 'comodin':phase('family');break;
  case 'pregunta':phase('question');break;
  default:end()
 }return true}
 function target(ids){if(s.phase!=='target')return false;const e=s.pending;ids=[...new Set(ids)];if(ids.length!==e.max||ids.some(x=>!rivals(s.turn).includes(x)))return false;const t=ids[0];
  if(e.type==='duelo'){phase('duel',{target:t});return true}
  if(e.type==='regalo'){phase('gift',{target:t});return true}
  if(e.type==='cambio'){let a=pick(s.players[s.turn].hand),b=pick(s.players[t].hand);if(a&&b){remove(s.turn,a.id);remove(t,b.id);s.players[s.turn].hand.push(b);s.players[t].hand.push(a);log('Una carta intercambiada al azar.')}end();return true}
  attack(ids);return true
 }
 function gift(id){if(s.phase!=='gift')return false;const c=remove(s.turn,id);if(!c)return false;s.players[s.pending.target].hand.push(c);log('Regalo enviado.');end();return true}
 function family(id){if(s.phase!=='family'||!FAMILIAS.some(f=>f.id===id))return false;s.family=id;log('Familia activa: '+FAMILIAS.find(f=>f.id===id).nombre+'.');end();return true}
 function pass(){if(s.phase==='turn'){const p=s.turn,a=draw(p);s.quiet=a.length?0:s.quiet+1;log(s.players[p].name+(a.length?' roba y pasa.':' pasa: mazo vacío.'));end();return true}if(['extra','question'].includes(s.phase)){end();return true}return false}
 function resolveRoulette() {
  if (s.phase !== 'roulette') return false;
  const target = s.pending.target;
  log('La ruleta eligió a '+s.players[target].name+'.');
  attack([target]);
  return true;
 }
 function auto(){if(s.phase==='roulette')return resolveRoulette();if(s.phase==='turn'){let c=s.players[s.turn].hand.filter(legal);if(!c.length)return pass();let normals=c.filter(x=>x.kind==='normal');return play(pick(normals.length&&rng()<.65?normals:c).id)}
 if(s.phase==='target'){let r=shuffle(rivals(s.turn));return target(r.slice(0,s.pending.max))}
 if(s.phase==='defense'){let t=s.pending.target,d=defenses(t);return defend(t,d.length&&rng()<.75?pick(d).id:null)}
 if(s.phase==='duel')return duel(s.pending.target,pick(['piedra','papel','tijera']));
 if(s.phase==='gift')return gift(pick(s.players[s.turn].hand).id);
 if(s.phase==='family'){let counts=FAMILIAS.map(f=>({id:f.id,n:s.players[s.turn].hand.filter(c=>c.family===f.id).length}));counts.sort((a,b)=>b.n-a.n);return family(counts[0].id)}
 if(s.phase==='extra'){let c=s.players[s.turn].hand.filter(compatible);return c.length?play(pick(c).id):pass()}
 if(s.phase==='question')return pass();return false}
 return {s,legal,compatible,play,target,gift,family,duel,duelBoth,defend,defenses,pass,auto,resolveRoulette};
}
