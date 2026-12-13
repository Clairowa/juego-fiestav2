// Protocolo independiente de Firebase. El anfitrión valida comandos y publica vistas sin manos ajenas.
import {createGame,FAMILIAS} from '../games/fiesta-cards.js?v=12.2';
export const GAME='fiesta-cards', MAX=8;
export const duration=p=>p==='defense'?8000:25000;
export const encode=JSON.stringify, decode=v=>v?.body?JSON.parse(v.body):null;
const clone=x=>JSON.parse(JSON.stringify(x));
const RPS=['piedra','papel','tijera'];
const pick=(a,rng)=>a[Math.floor(rng()*a.length)];
const questions=['¿Un viaje improvisado o una fiesta en casa?','¿Karaoke o pista de baile?','¿Ser el DJ o elegir a los invitados?','¿Una noche de juegos o de películas?','¿Música de antes o de ahora?'];
export function nueva(mode,players,now,match,rng=Math.random){
 if(!['normal','fiesta'].includes(mode)||players.length<2||players.length>MAX)throw Error('Se necesitan de 2 a 8 jugadores.');
 const g=createGame(mode,players.map(p=>p.name),rng);
 return {match,rev:0,deadline:now+duration(g.s.phase),people:players.map(p=>({uid:p.uid,name:p.name,character:p.character})),state:g.s,choices:{},question:null};
}
export function vistas(model){
 const {state:s,match,rev,deadline,people,choices,question}=model;
 const {target,max,type,n,source}=s.pending||{};
 const pending=s.pending?{target,max,type,n,source}:null;
 const pub={match,rev,seq:s.seq,mode:s.mode,deadline,people,players:s.players.map(p=>({count:p.hand.length,shots:p.shots,marks:p.marks})),turn:s.turn,phase:s.phase,pending,top:s.top,family:s.family,deckCount:s.deck.length,extra:s.extra,logs:s.logs,winners:s.winners,duelReady:Object.keys(choices),question};
 const wrap=body=>({match,rev,body:encode(body)});
 return {private:wrap(model),public:{...wrap(pub),seq:s.seq},hands:Object.fromEntries(people.map((p,i)=>[p.uid,wrap(s.players[i].hand)]))};
}
export function aplicar(model,uid,cmd,now,rng=Math.random){
 if(!model||model.state.phase==='over')return null;
 const m=clone(model),g=createGame(m.state.mode,[],rng,m.state),s=g.s,actor=m.people.findIndex(p=>p.uid===uid),p=s.phase;
 const timeout=cmd?.type==='timeout';
 if(timeout&&now<m.deadline)return null;
 if(!timeout&&(actor<0||cmd.match!==m.match||cmd.seq!==s.seq||now>m.deadline))return null;
 let ok=false;const a=cmd?.data;
 if(timeout){
   if(p==='turn'||p==='extra'||p==='question')ok=g.pass();
   else if(p==='defense')ok=g.defend(s.pending.target);
   else if(p==='duel'){ok=g.duelBoth(m.choices[s.turn]||pick(RPS,rng),m.choices[s.pending.target]||pick(RPS,rng))}
   else ok=g.auto(); // destino, familia o regalo al azar si nadie decide a tiempo
 }else if(p==='defense'){
   if(cmd.type==='defend'&&typeof a==='string')ok=g.defend(actor,a);
   else if(cmd.type==='accept'&&actor===s.pending.target)ok=g.defend(actor);
 }else if(p==='duel'){
   if(cmd.type!=='duel'||![s.turn,s.pending.target].includes(actor)||!RPS.includes(a)||m.choices[actor])return null;
   m.choices[actor]=a;ok=true;
   if(m.choices[s.turn]&&m.choices[s.pending.target])ok=g.duelBoth(m.choices[s.turn],m.choices[s.pending.target]);
 }else if(actor===s.turn){
   if((p==='turn'||p==='extra')&&cmd.type==='play'&&typeof a==='string')ok=g.play(a);
   else if(['turn','extra','question'].includes(p)&&cmd.type==='pass')ok=g.pass();
   else if(p==='target'&&cmd.type==='target'&&Array.isArray(a)&&a.every(Number.isInteger))ok=g.target(a);
   else if(p==='gift'&&cmd.type==='gift'&&typeof a==='string')ok=g.gift(a);
   else if(p==='family'&&cmd.type==='family'&&typeof a==='string')ok=g.family(a);
 }
 if(!ok)return null;
 m.rev++;
 if(s.seq!==model.state.seq){m.deadline=s.phase==='over'?0:now+duration(s.phase);m.choices={};m.question=s.phase==='question'?pick(questions,rng):null}
 return m;
}
export function legal(p,hand,i){
 if(!p||p.turn!==i||!['turn','extra'].includes(p.phase))return [];
 return hand.filter(c=>c.kind==='normal'?(c.family===p.family||Math.abs(c.rank-p.top.rank)===1):p.phase==='turn'&&(!['regalo','manos','cambio'].includes(c.type)||hand.length>=2));
}
export function defensas(p,hand,i){
 if(!p||p.phase!=='defense')return [];
 return hand.filter(c=>c.kind==='defensa'&&(p.pending.target===i||c.type==='salvavidas')&&!(c.type==='rebote'&&p.pending.source===p.pending.target));
}
