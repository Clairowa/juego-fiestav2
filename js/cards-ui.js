import {barraSocial} from './social.js?v=12.4.1';
import {el,conSvg} from './dom.js?v=12.4.1';
import {svg,desdeSala} from './characters.js?v=12.4.1';
import {ir} from './navigation.js?v=12.4.1';
import {olvidarSala} from './state.js?v=12.4.1';
import * as S from './rooms.js?v=12.4.1';
import {conectarCards,reiniciarCards} from './cards-online.js?v=12.4.1';
import {legal,defensas} from './cards-protocol.js?v=12.4.1';
import {FAMILIAS,SPECS,FILTROS,cardLabel} from '../games/fiesta-cards.js?v=12.4.1';
import {crearPantallaActiva} from './wake-lock.js?v=12.4.1';
const node=(tag,cls,...kids)=>el(tag,{class:cls},...kids);
function button(t,fn,cls='alt',disabled=false){const b=el('button',{type:'button',class:'fc-btn '+cls,disabled},t);b.addEventListener('click',fn);return b}
function avatar(p){return conSvg('span',{class:'fc-avatar','aria-hidden':'true'},svg(desdeSala(p.character),p.name))}
function card(c,fn,selected=false,valid=false){
 const normal=c.kind==='normal',f=normal?FAMILIAS.find(x=>x.id===c.family):null, spec=normal?null:SPECS[c.type];
 const n=el(fn?'button':'div',{class:'fc-card '+c.kind+(selected?' picked':'')+(valid?' playable':''),style:'--card:'+(normal?f.color:FILTROS[c.kind]),type:fn?'button':null,'aria-label':cardLabel(c)},
 node('span','fc-corner',normal?f.sim:spec[1]),node('span','fc-symbol',normal?String(c.rank):spec[1]),node('span','fc-cardname',normal?f.nombre:spec[0]),node('span','fc-kind',normal?'NORMAL':c.kind.toUpperCase()));
 if(fn)n.addEventListener('click',fn);return n;
}
// La ruleta es solo la presentación del resultado decidido por el anfitrión.
const wheelColors = ['#ffd24b','#70e3f7','#ff80ad','#b49aff','#a5efb0','#faae79','#84a9ff','#f9b7f0'];
function ruleta(p, now) {
  const count = p.people.length, step = 360/count, target = p.pending.target;
  const elapsed = Math.max(0, 3600 - (p.deadline - now));
  const spin = Math.max(0, Math.min(2600, elapsed));
  const ring = node('div','fc-wheel');
  ring.style.background = 'conic-gradient(from '+(-step/2)+'deg,'+
    p.people.map((_,i)=>wheelColors[i]+' '+i*step+'deg '+(i+1)*step+'deg').join(',')+')';
  ring.style.setProperty('--fc-spin', (1440 - target*step)+'deg');
  ring.style.animationDelay = '-'+spin+'ms';
  p.people.forEach((pl,i)=>{
    const a = i*2*Math.PI/count;
    const icon = node('div','fc-wheel-player',avatar(pl));
    icon.style.left=(50+34*Math.sin(a))+'%';
    icon.style.top=(50-34*Math.cos(a))+'%';
    icon.setAttribute('title',pl.name);
    ring.append(icon);
  });
  const center=node('div','fc-wheel-center','FP');
  const wrap=node('div','fc-wheel-wrap',ring,center,node('span','fc-wheel-pointer'));
  const result=node('div','fc-wheel-result',avatar(p.people[target]),node('strong','',p.people[target].name));
  result.style.animationDelay='-'+elapsed+'ms';
  return node('div','fc-roulette',wrap,result);
}
const describe=c=>c.kind==='normal'?'Juega por familia o número consecutivo.':SPECS[c.type][3];
export function pintarCards(app,{codigo},ctx){
 let view=null,selected=null,targets=[],seq=-1,match=null,revision=-1,busy=false,disposed=false,confirm=false,releaseTimer=null,noticeTimer=null,lastPopup='',lastTop='',lastCards=new Set();
 const root=node('section','fc-root'),header=node('header','fc-head'),brand=node('div','fc-brand','FIESTA ',node('b','','CARDS ▷'));
 const notice=node('p','fc-notice'),seats=node('div','fc-seats'),top=node('div','fc-top'),deck=node('button','fc-deck'),active=node('div','fc-family'),turn=node('div','fc-turn'),clock=node('span','fc-clock'),status=node('div','fc-status'),hand=node('div','fc-hand'),hint=node('div','fc-hint'),handCount=node('small','fc-count'),actions=node('div','fc-actions'),feed=node('ul','fc-feed');
 const overlay=node('div','fc-overlay'),dialog=el('section',{class:'fc-dialog',role:'dialog','aria-modal':'true','aria-labelledby':'fc-event-title',tabindex:'-1'}),eventLabel=node('span','fc-eyebrow'),eventClock=node('span','fc-clock'),eventContent=node('div','fc-event-content');
 overlay.hidden=true;dialog.append(node('div','fc-event-head',eventLabel,eventClock),eventContent);overlay.append(dialog);
 const rules=node('div','fc-overlay fc-rules'),ruleDialog=el('section',{class:'fc-dialog',role:'dialog','aria-modal':'true','aria-label':'Cómo jugar'});rules.hidden=true;rules.append(ruleDialog);
 ruleDialog.append(node('h2','','Cómo jugar'),node('p','','Una sola pila. Juega por familia o número consecutivo; las cartas especiales se pueden usar en tu turno. Robar termina el turno. Gana quien queda sin cartas tras resolver los efectos.'),node('p','','Normal: los ataques hacen robar cartas. Fiesta: cada tres fichas virtuales provocan un robo. Tienes ocho segundos para reaccionar. El reloj sigue mientras lees las reglas.'),
 ...Object.values(SPECS).map(v=>node('div','fc-rule',node('b','',v[0]),node('p','',v[3]))),button('Cerrar',()=>{rules.hidden=true},'confirm'));
 const wakeStatus=node('p','fc-wake'),wakeBtn=button('Reintentar',()=>wake.pedir());
 wakeStatus.hidden=true;wakeBtn.hidden=true;
 const wake=crearPantallaActiva(state=>{
  wakeStatus.hidden=state==='inactiva';wakeBtn.hidden=state==='inactiva'||state==='activa'||state==='solicitando';
  wakeStatus.textContent=state==='activa'?'Pantalla activa · No cambies de aplicación durante la partida.':state==='solicitando'?'Manteniendo tu pantalla activa…':'Eres anfitrión: evita bloquear la pantalla o cambiar de aplicación.';
  if(!wakeBtn.hidden)wakeStatus.append(' ',wakeBtn);
 });
 const exit=button('Salir',async()=>{if(!confirm){confirm=true;flash('Toca Salir otra vez para abandonar la sala.');setTimeout(()=>{confirm=false},4000);return;}await S.salirDeSala(codigo);if(ctx.vigente())ir('menu')});
 header.append(node('div','',brand,node('small','fc-room','SALA '+codigo)),node('div','fc-head-actions',button('Reglas',()=>{rules.hidden=false}),exit));
 deck.type='button';deck.addEventListener('click',()=>send('pass'));
 const table=node('section','fc-table',seats,node('div','fc-table-mid',node('div','fc-pack',deck,node('small','','MAZO')),node('div','fc-pack',top,active)),node('div','fc-turnbar',turn,clock),status);
 const handRegion=node('section','fc-hand-region',node('div','fc-hand-head',node('h2','','Tu mano'),handCount),hand,hint,actions);
 root.append(header,wakeStatus,notice,node('div','fc-layout',node('div','fc-main',table,handRegion),node('aside','fc-side',node('section','fc-panel',node('h2','','Lo que acaba de pasar'),feed),node('section','fc-panel fc-legend',node('h2','','Tipos de carta'),node('p','','🟣 Normal · 🩷 Ataque · 💚 Defensa · 🩵 Acción')))),overlay,rules);
 const social=barraSocial({juego:'fiesta-cards',contexto:ctx,canal:S.canalReacciones?.(codigo)});
 handRegion.append(social.barra);
 app.append(root);status.textContent='Conectando con la mesa…';
 function flash(t){notice.textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{notice.textContent=''},4000)}
 // Guardar el scroll de la mano y del selector emergente al tocar una carta.
 function choose(c){selected=c.id;render()}
 async function send(type,data=null){if(!view||busy)return;busy=true;const old=revision;try{await transport.send(view.p,type,data)}catch(e){flash('No se pudo enviar. Revisa tu conexión e inténtalo otra vez.');busy=false;render();return}
 clearTimeout(releaseTimer);releaseTimer=setTimeout(()=>{if(revision===old){busy=false;render()}},1200)}
 function eventHand(cards,confirmText,action){
  const row=node('div','fc-event-hand');row.scrollLeft=0;
  for(const c of cards)row.append(card(c,()=>{const x=row.scrollLeft;choose(c);const r=eventContent.querySelector('.fc-event-hand');if(r)r.scrollLeft=x},selected===c.id,true));
  const c=cards.find(c=>c.id===selected);
  eventContent.append(row,node('p','fc-hint',c?describe(c):'Toca una carta para seleccionarla.'),button(confirmText,()=>send(action,selected),'confirm',!c||busy))
 }
 function render(){
  if(!view||disposed)return;const {p,hand:cards,me,room}=view;
  if(me<0){overlay.hidden=true;status.textContent='No estabas conectado cuando comenzó la partida. Espera a la siguiente.';return}
  const isMy=p.turn===me,player=i=>p.people[i]?.name||'Jugador',isTarget=p.pending?.target===me;
  const valid=legal(p,cards,me),def=defensas(p,cards,me),current=cards.find(c=>c.id===selected);
  seats.replaceChildren(...p.people.map((pl,i)=>{const live=room.jugadores.find(j=>j.uid===pl.uid);return node('div','fc-seat'+(i===p.turn?' active':'')+(!live?.online?' offline':''),avatar(pl),node('div','',node('b','',pl.name+(i===me?' (tú)':'')),node('small','',String(p.players[i].count)+' cartas'+(p.mode==='fiesta'?' · '+p.players[i].shots+' ✦':''))))}));
  const discard=card(p.top);if(lastTop&&lastTop!==p.top.id)discard.classList?.add('fc-arrive');lastTop=p.top.id;top.replaceChildren(discard);const f=FAMILIAS.find(f=>f.id===p.family);active.textContent='ACTIVA: '+f.nombre;active.style.background=f.color;
  deck.replaceChildren(node('b','','FP'),node('small','',p.deckCount+' cartas'));deck.disabled=!isMy||p.phase!=='turn'||busy;
  turn.textContent=p.phase==='over'?'¡Fin de la partida!':p.phase==='defense'?'Defensa · '+player(p.pending.target):p.phase==='duel'?'Duelo · '+player(p.turn)+' vs '+player(p.pending.target):isMy?'Tu turno':player(p.turn)+' está jugando';
  handCount.textContent=cards.length+' cartas'+(p.mode==='fiesta'?' · '+p.players[me].marks+'/3 fichas':'');
  const prev=hand.scrollLeft;hand.replaceChildren(...cards.map(c=>{const el=card(c,()=>choose(c),c.id===selected,valid.some(x=>x.id===c.id)||def.some(x=>x.id===c.id));if(lastCards.size&&!lastCards.has(c.id))el.classList?.add('fc-drawn');return el}));hand.scrollLeft=prev;lastCards=new Set(cards.map(c=>c.id));
  hint.textContent=current?cardLabel(current)+' · '+describe(current):'Selecciona una carta para ver su efecto.';
  actions.replaceChildren(button('JUGAR CARTA',()=>send('play',selected),'confirm',busy||!valid.some(c=>c.id===selected)),button(p.phase==='extra'?'Terminar turno':'Robar y pasar',()=>send('pass'),'alt',busy||!isMy||!['turn','extra'].includes(p.phase)));
  feed.replaceChildren(...p.logs.slice(0,12).map(x=>node('li','',x)));
  status.textContent=p.phase==='turn'?(isMy?'Elige una carta válida o roba del mazo.':'Esperando a '+player(p.turn)+'…'):p.phase==='extra'?'Jugada extra: '+p.extra+' carta(s).':'Resolviendo carta especial…';
  const popup=p.phase==='roulette'||p.phase==='defense'||p.phase==='duel'||isMy&&['target','gift','family','question'].includes(p.phase)||p.phase==='question';
  const popupKey=p.match+':'+p.seq, newEvent=lastPopup!==popupKey;
  const wasHidden=overlay.hidden;overlay.hidden=!popup;
  // No reiniciar una ruleta por cambios de presencia ni por repintados.
  if(p.phase==='roulette'&&!newEvent&&!wasHidden){tick();return}
  lastPopup=popupKey;eventContent.replaceChildren();eventLabel.textContent='EVENTO DE CARTA';
  const title=t=>eventContent.append(el('h3',{id:'fc-event-title'},t));const para=t=>eventContent.append(node('p','',t));
  function group(...b){eventContent.append(node('div','fc-event-buttons',...b))}
  if(p.phase==='over'){
    overlay.hidden=true;clock.hidden=true;status.replaceChildren(node('h3','',p.winners.map(player).join(' y ')+' ganó'),node('p','','Partida completada.'));
    if(room.esAnfitrion)status.append(button('Volver al lobby',async()=>{try{await reiniciarCards(codigo)}catch{flash('No se pudo volver al lobby.')}},'confirm'));
    else status.append(node('p','','Esperando a que el anfitrión vuelva al lobby.'));
  }else if(p.phase==='roulette'){
    eventLabel.textContent='RULETA';title('¿A quién le toca?');eventContent.append(ruleta(p,transport.now()));
  }else if(p.phase==='defense'){
    eventLabel.textContent='⚡ REACCIÓN';title(player(p.pending.target)+' recibió un ataque');
    eventContent.append(node('div','fc-die'+(newEvent?' fc-die-new':''),node('b','',['⚀','⚁','⚂'][p.pending.n-1]),node('span','',p.pending.n+(p.mode==='fiesta'?' FICHA(S)':' CARTA(S)'))));
    para(def.length?'Puedes seleccionar una defensa antes de que termine el tiempo.':'Esperando la reacción.');
    if(def.length)eventHand(def,'Activar defensa','defend');
    if(isTarget)group(button('Aceptar efecto',()=>send('accept'),'alt',busy));
  }else if(p.phase==='target'&&isMy){
    const gift=p.pending.type==='regalo';eventLabel.textContent='ELIGE JUGADOR';title(gift?'¿A quién le regalas?':p.pending.max===2?'Elige a dos rivales':'¿A quién eliges?');para('Selecciona y confirma.');
    const list=node('div','fc-targets');p.people.forEach((pl,i)=>{if(i===me)return;const b=button('',()=>{if(targets.includes(i))targets=targets.filter(x=>x!==i);else if(p.pending.max===1)targets=[i];else if(targets.length<p.pending.max)targets.push(i);render()},targets.includes(i)?'selected':'alt',busy);b.append(avatar(pl),node('span','',pl.name));b.setAttribute('aria-pressed',String(targets.includes(i)));list.append(b)});eventContent.append(list,button('Confirmar',()=>send('target',targets),'confirm',busy||targets.length!==p.pending.max));
  }else if(p.phase==='gift'&&isMy){eventLabel.textContent='REGALO';title('Regala una carta a '+player(p.pending.target));para('Elige una carta de tu mano.');eventHand(cards,'Enviar regalo','gift');
  }else if(p.phase==='duel'){
    eventLabel.textContent='DUELO';title('Piedra, papel o tijera');para(player(p.turn)+' vs '+player(p.pending.target)+'. El perdedor recibe el efecto.');
    if((isMy||isTarget)&&!p.duelReady.includes(String(me)))group(...['piedra','papel','tijera'].map(x=>button(x,()=>send('duel',x),'alt',busy)));
    else para('Esperando las elecciones secretas…');
  }else if(p.phase==='family'&&isMy){eventLabel.textContent='COMODÍN';title('Elige la familia activa');para('La carta central conserva su número.');group(...FAMILIAS.map(f=>button(f.sim+' '+f.nombre,()=>send('family',f.id),'alt',busy)));
  }else if(p.phase==='question'){eventLabel.textContent='PREGUNTA EXPRESS';title(p.question||'¡Comenten una pregunta!');para('Compartan su elección con el grupo.');if(isMy)group(button('Continuar',()=>send('pass'),'confirm',busy));}
  if(popup&&wasHidden)dialog.focus();tick();
 }
 function tick(){if(!view||disposed)return;const p=view.p,left=Math.max(0,Math.ceil((p.deadline-transport.now())/1000));clock.hidden=p.phase==='over';clock.textContent=left+' s';eventClock.textContent=left+' s'}
 const transport=conectarCards(codigo,{alCambiar:v=>{
  if(!ctx.vigente())return;
  if(v.p.match!==match||v.p.seq!==seq){
   const sonido = {roulette:'ruleta',defense:'defensa',over:'final'}[v.p.phase];
   window.fiestaSound?.play(sonido || (v.p.turn===v.me?'turno':'carta'));
   if (overlay.hidden === false || !['turn','extra'].includes(v.p.phase)) social.barra.querySelector('dialog')?.close();
   social.actualizar(v.me < 0 ? [] : [{id:String(v.me),name:v.p.people[v.me].name}],codigo+':'+v.p.match+':'+v.me);
   selected=null;targets=[];seq=v.p.seq;match=v.p.match;busy=false}
  if(v.p.rev!==revision){revision=v.p.rev;busy=false;clearTimeout(releaseTimer)}
  view=v;wake.actualizar(v.room.esAnfitrion&&v.p.phase!=='over');render();
 },alSalir:motivo=>{if(!ctx.vigente())return;if(motivo==='lobby'){ir('lobby',{codigo},{reemplazar:true});return}olvidarSala();S.detenerPresencia();ir('pronto',{titulo:'Saliste de la sala',texto:'La sala se cerró o ya no perteneces a ella.',sinChip:true})},alError:e=>{console.warn(e);flash('Problemas de conexión. Si persiste, vuelve a tu sala.')}});
 const timer=setInterval(tick,200);
 ctx.alSalir(()=>{disposed=true;wake.cerrar();transport.close();clearInterval(timer);clearTimeout(releaseTimer);clearTimeout(noticeTimer);overlay.hidden=true;rules.hidden=true});
}
