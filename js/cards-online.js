// RTDB: manos por uid; la baraja completa es accesible sólo al anfitrión de confianza.
import {ref,get,set,update,onValue} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import {getDb,getUid} from './firebase.js?v=12.3.2';
import * as S from './rooms.js?v=12.3.2';
import {nueva,vistas,aplicar,decode,encode,GAME} from './cards-protocol.js?v=12.3.2';
const path=(codigo,s='')=>ref(getDb(),'rooms/'+codigo+(s?'/'+s:''));
// .info es un nodo local del SDK; no se consulta con get() al servidor.
function leerDesfase(){
 return new Promise((resolve,reject)=>{
  let off,finished=false;
  const done=(error,value)=>{
   if(finished)return;finished=true;clearTimeout(timer);queueMicrotask(()=>off?.());
   if(error)reject(new Error('No se pudo sincronizar el reloj de Fiesta Cards.',{cause:error}));
   else resolve(Number.isFinite(value)?value:0);
  };
  const timer=setTimeout(()=>done(new Error('Tiempo agotado')),8000);
  try{off=onValue(ref(getDb(),'.info/serverTimeOffset'),s=>done(null,s.val()),e=>done(e));}
  catch(e){done(e)}
 });
}
export const fijarModalidad=(codigo,modo)=>set(path(codigo,'meta/cardsMode'),modo);
export async function iniciarCards(codigo,est){
 const meta=(await get(path(codigo,'meta'))).val();
 const players=S.ordenar((await get(path(codigo,'players'))).val()).filter(j=>j.online);
 if(meta?.host!==getUid()||meta.state!=='lobby'||meta.game!==GAME||players.length<2||players.length>8)throw Error('La sala cambió o no hay de 2 a 8 jugadores.');
 const mode=meta.cardsMode==='normal'?'normal':'fiesta';
 const match=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const offset=await leerDesfase();
 const model=nueva(mode,players,Date.now()+offset,match);
 const v=vistas(model);
 await update(path(codigo),{'meta/state':'cards','meta/cardsMode':mode,'cards/private':v.private,'cards/public':v.public,'cards/hands':v.hands,'cards/inbox':null});
}
export const reiniciarCards=codigo=>update(path(codigo),{'meta/state':'lobby','cards':null});
export function conectarCards(codigo,{alCambiar,alSalir,alError}){
 const uid=getUid();let active=true,room=null,pub=null,hand=null,model=null,inbox={},busy=false,offset=0,hostStop=[],stamp='',seen=new Set();
 const now=()=>Date.now()+offset;
 const stopHost=()=>{hostStop.forEach(f=>f());hostStop=[];model=null;inbox={};seen.clear();};
 const relevo=S.vigilarRelevo(codigo);
 function view(){
  if(!active||!room||!pub)return;
  const p=decode(pub),me=p?.people.findIndex(j=>j.uid===uid);
  if(me===-1){alCambiar({p,hand:[],room,me,now});return;}
  if(!p||!hand||pub.match!==hand.match||pub.rev!==hand.rev)return;
  const cards=decode(hand);if(!cards)return;
  alCambiar({p,hand:cards,room,me,now});
 }
 function fail(e){if(active)alError(e);}
 async function process(){
  if(!active||!room?.esAnfitrion||!model||busy||room.meta.state!=='cards')return;
  let next=null;
  for(const [u,raw] of Object.entries(inbox||{})){
   if(!room.jugadores.some(j=>j.uid===u&&j.online)||!raw||raw.match!==model.match||raw.seq!==model.state.seq)continue;
   const key=u+':'+raw.id;if(seen.has(key))continue;seen.add(key);
   let data;try{data=JSON.parse(raw.data)}catch{continue}
   next=aplicar(model,u,{...raw,data},now());
   if(next)break;
  }
  if(!next&&now()>=model.deadline)next=aplicar(model,null,{type:'timeout'},now());
  if(!next)return;
  busy=true;
  try{
   const v=vistas(next);
   // Toda revisión se publica atómicamente, incluso las manos privadas.
   const updates={'cards/private':v.private,'cards/public':v.public};
   for(const [u,h] of Object.entries(v.hands))updates['cards/hands/'+u]=h;
   await update(path(codigo),updates);
   if(active&&room?.esAnfitrion&&(!model||model.rev<next.rev))model=next;
  }catch(e){if(active&&room?.esAnfitrion){console.warn('Fiesta Cards',e);seen.clear();try{model=decode((await get(path(codigo,'cards/private'))).val())}catch{}fail(e);}}
  finally{busy=false;}
 }
 const off=[
  onValue(ref(getDb(),'.info/serverTimeOffset'),s=>{offset=s.val()||0;}),
  onValue(path(codigo,'cards/public'),s=>{pub=s.val();view()},fail),
  onValue(path(codigo,'cards/hands/'+uid),s=>{hand=s.val();view()},fail),
  S.observarSala(codigo,{alCambiar:est=>{
    const was=room?.esAnfitrion;room=est;
    if(est.meta.state==='lobby'){alSalir('lobby');return}
    relevo.revisar(est);
    if(est.esAnfitrion&&!was){
      hostStop=[onValue(path(codigo,'cards/private'),s=>{const m=decode(s.val());if(m&&(!model||m.match!==model.match||m.rev>=model.rev)){if(stamp!==m.match+':'+m.state.seq){seen.clear();stamp=m.match+':'+m.state.seq}model=m;}process()},e=>{if(room?.esAnfitrion)fail(e)}),
      onValue(path(codigo,'cards/inbox'),s=>{inbox=s.val()||{};process()},e=>{if(room?.esAnfitrion)fail(e)})];
    }else if(!est.esAnfitrion&&was)stopHost();
    view();process();
  },alSalir}),
 ];
 const timer=setInterval(process,300);
 return {now,async send(p,type,data=null){
    if(!active)throw Error('La partida está cerrada.');
    const id=globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2);
    await set(path(codigo,'cards/inbox/'+uid),{id,match:p.match,seq:p.seq,type,data:encode(data)});
 },close(){active=false;clearInterval(timer);relevo.detener();off.forEach(f=>f());stopHost();}};
}
