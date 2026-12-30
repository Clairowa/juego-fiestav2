import { azar } from "../js/mesa.js?v=20.0.0";
import { barajar } from "../js/content-manager.js?v=20.0.0";

export const mesas=["Ruleta","Blackjack","Dados mentirosos","Tragamonedas","Todo o nada"];
const fichas=[50,100,200];
const frutas=["★","♥","7","♦","♣"];
const palos=["♠","♥","♣","♦"];
const rangos=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const sectores=["Rojo","Negro","Cero"];
const baraja=()=>barajar(palos.flatMap(p=>rangos.map(r=>r+p)));
export function valor(mano) {
  let total=0, ases=0;
  for (const carta of mano) {
    const r=carta.slice(0,-1);
    if (r==="A") ases++;
    total+=r==="A"?11:Number(r)||10;
  }
  while (ases>0 && total>21) {total-=10; ases--;}
  return total;
}
export function pago21(mano,banca) {
  const m=valor(mano), b=valor(banca);
  if (m>21) return -1;
  if (m===b) return 0;
  return b>21 || m>b ? 1 : -1;
}
export function color(n) {
  return !n?2:[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36].includes(n)?0:1;
}
export function premio(rodillos) {
  return [0,9,1,-1][new Set(rodillos).size];
}
function cambio(s,i,diferencia) {
  s.saldos[i]+=diferencia;
  s.delta[i]+=diferencia;
}
const firmado = n=>n>0?"+"+n:String(n);
const saldo = s=>s.names[s.i]+" · "+s.saldos[s.i]+" fichas";
const tabla = s=>({tipo:"puntos",valores:s.saldos,unidad:"fichas"});
const rotar = s=>(s.i+1)%s.names.length;
const limites = s=>fichas.filter(f=>f<=s.saldos[s.i]);
const sello = s=>"Mesa "+s.ronda+(s.torneo?"/5":"")+" · "+mesas[s.mesa];
const resumen = s=>s.names.map((nombre,i)=>({
  nombre, saldo:s.saldos[i], cambio:s.delta[i], jugada:s.filas[i]
}));
function abrir(s,m) {
  s.ronda++;
  s.mesa=m;
  s.i=s.primero=(s.ronda-1)%s.names.length;
  s.delta=s.names.map(()=>0);
  s.jugadas=[];
  s.apuestas=[];
  s.resultado="";
  s.filas=[];
  // En la mesa de dados se arriesgan exactamente 50 por duelo.
  if (m===2) {
    s.dados=s.names.map(()=>1+azar(6));
    s.anuncio=null;
    s.phase="mentir";
  } else s.phase="fichas";
}
function otraMesa(s) {
  if (s.torneo && s.ronda===mesas.length) {s.phase="fin"; return;}
  // Una ayuda solo para quien se quedó sin fichas, sin compras ni deuda.
  s.saldos=s.saldos.map(x=>x||50);
  if (s.torneo) abrir(s,s.ronda);
  else {s.i=0; s.phase="libre";}
}
function animar(s,now) {
  s.phase="suerte";
  s.end=now+2350;
}
function cobrar(s) {
  s.phase="caja";
  s.i=0;
}
function siguiente(s,now) {
  s.i=rotar(s);
  if (s.i!==s.primero) s.phase="fichas";
  else if (s.mesa===1) {s.resultado="Manos cerradas"; cobrar(s);}
  else animar(s,now);
}
function cerrarMano(s) {
  while (valor(s.banca)<17) s.banca.push(s.mazo.pop());
  const ganancia=pago21(s.mano,s.banca)*s.apuestas[s.i];
  cambio(s,s.i,ganancia);
  s.filas[s.i]=valor(s.mano)+" vs. "+valor(s.banca);
  s.resultado=(ganancia>0?"¡Ganaste! ":ganancia?"Pierdes ":"Empate · ")+firmado(ganancia);
  s.phase="manoFinal";
  delete s.mazo;
}
function repartir(s) {
  s.mazo=baraja();
  s.mano=[s.mazo.pop(),s.mazo.pop()];
  s.banca=[s.mazo.pop(),s.mazo.pop()];
  s.phase="veintiuno";
  if (valor(s.mano)===21) cerrarMano(s);
}
function tiempo(s) {
  delete s.end;
  if (s.mesa===0) {
    const n=azar(37), ganador=color(n);
    s.resultado=n+" · "+sectores[ganador];
    s.jugadas.forEach((sector,i)=>{
      if (!s.apuestas[i]) return;
      cambio(s,i,s.apuestas[i]*(sector!==ganador?-1:ganador===2?35:1));
      s.filas[i]=sectores[sector]+" × "+s.apuestas[i];
    });
  } else if (s.mesa===2) {
    const {cantidad,cara,autor}=s.anuncio;
    const reales=s.dados.filter(n=>n===cara).length;
    const gana=reales>=cantidad?autor:s.i;
    cambio(s,gana,50);
    cambio(s,gana===autor?s.i:autor,-50);
    s.resultado=s.names[gana]+" gana el duelo";
    s.duelo="Se cantó "+cantidad+" × "+cara+" · había "+reales;
    s.filas=s.dados.map(d=>"Dado · "+d);
    delete s.dados;
  } else if (s.mesa===3) {
    s.resultado="¡Rodillos parados!";
    s.apuestas.forEach((f,i)=>{
      if (!f) return;
      const tirada=Array.from({length:3},()=>frutas[azar(frutas.length)]);
      cambio(s,i,f*premio(tirada));
      s.filas[i]=tirada.join("  ");
    });
  } else {
    const lado=azar(2);
    s.resultado=lado?"Luna":"Sol";
    s.jugadas.forEach((eleccion,i)=>{
      if (!s.apuestas[i]) return;
      if (eleccion!==2) cambio(s,i,s.apuestas[i]*(eleccion===lado?1:-1));
      s.filas[i]=["Sol","Luna","Se plantó"][eleccion];
    });
  }
  cobrar(s);
}
const apuesta = s=>s.anuncio ? s.names[s.anuncio.autor]+" dice que hay al menos "+s.anuncio.cantidad+
  " dados con el "+s.anuncio.cara+"." : "Hay un dado por persona. Apuesta cuántos muestran la misma cara.";
function vista(s) {
  const escena={tipo:"casino", sello:sello(s), mesa:s.mesa};
  const mano=s.phase==="manoFinal";
  switch(s.phase) {
    case "inicio":return {title:"Fiesta Casino",note:"1 000 fichas de juego por persona.",buttons:["Campeonato","Mesa libre"]};
    case "libre":return {title:"Elige una mesa",buttons:mesas};
    case "fichas":
      if (s.mesa===4) return {title:"¿Duplicas o te plantas?",note:"Arriesga tu saldo entero al sol o la luna, o conserva tus fichas.",
        escena:{...escena,filas:[saldo(s)]},buttons:["Sol ☀","Luna ☾","Me planto"]};
      return {title:"Elige tus fichas", escena:{...escena,filas:[saldo(s)]},
        note:["Un giro para todos. Elige después un color.",
          "Supera a la banca sin pasarte de 21. La banca pide hasta 17.", "",
          "Pareja duplica. Trío devuelve diez veces tu apuesta."][s.mesa],
        buttons:limites(s).map(n=>n+" fichas")};
    case "color":return {title:"¿Dónde van tus "+s.apuestas[s.i]+" fichas?",escena,
      note:"Rojo o negro pagan el doble. El cero devuelve 36 veces lo apostado.",buttons:[...sectores,"Cambiar monto"]};
    case "veintiuno":case "manoFinal":
      return {title:mano?s.resultado:"Tienes "+valor(s.mano),note:"En juego · "+s.apuestas[s.i]+" fichas",
        escena:{...escena,cartas:[mano?s.banca:[s.banca[0],"?"],s.mano],
          rotulos:["Banca"+(mano?" · "+valor(s.banca):""),"Tu mano · "+valor(s.mano)]},
        buttons:mano?["Continuar"]:["Pedir","Plantarse"]};
    case "mentir":case "cantidad": {
      const cuenta=s.phase==="cantidad";
      const max=s.anuncio?.cantidad===s.names.length;
      return {privado:true, title:"Tu dado · "+s.dados[s.i],tituloPublico:"Dados mentirosos",
        publico:apuesta(s), escena, note:apuesta(s)+(cuenta?" Sube la cantidad.":" Elige la cara o acusa. El duelo vale 50 fichas."),
        buttons:cuenta ? [...Array.from({length:s.names.length},(_,i)=>i<(s.anuncio?.cantidad||0)?null:(i+1)+" × "+s.cara),"Volver"]
          : [...(max?[]:Array.from({length:6},(_,i)=>"Cara "+(i+1))), ...(s.anuncio?["¡Mentira!"]:[])]};
    }
    case "suerte":return {title:["¡Gira la rueda!","","¡A mostrar los dados!","Giran los rodillos","¿Sol o luna?"][s.mesa],
      escena:{...escena,giro:true},buttons:[]};
    case "caja":return {title:s.resultado,escena:{...escena,balances:resumen(s),detalle:s.mesa===2?s.duelo:s.resultado},
      note:s.saldos.includes(0) && !(s.torneo && s.ronda===5)?"Quien quedó en cero recibe 50 fichas al abrir la próxima mesa.":"",
      buttons:s.torneo?[s.ronda===5?"Ver podio":"Siguiente · "+mesas[s.ronda]]:["Otra mesa","Ver podio"]};
    case "fin":return {title:"Cierre del casino",panel:tabla(s),note:"Saldo final en fichas ficticias."};
  }
}
function actuar(s,a,t,now) {
  switch(s.phase) {
    case "inicio":
      s.saldos=s.names.map(()=>1000);
      s.torneo=!a;
      s.ronda=0;
      otraMesa(s); break;
    case "libre":abrir(s,a); break;
    case "fichas":
      if (s.mesa===4) {
        s.jugadas[s.i]=a; s.apuestas[s.i]=s.saldos[s.i]; siguiente(s,now); break;
      }
      s.apuestas[s.i]=limites(s)[a];
      if (s.mesa===0) s.phase="color";
      else if (s.mesa===1) repartir(s);
      else siguiente(s,now);
      break;
    case "color":
      if (a===3) s.phase="fichas";
      else {s.jugadas[s.i]=a;siguiente(s,now);}
      break;
    case "veintiuno":
      if (!a) s.mano.push(s.mazo.pop());
      if (a || valor(s.mano)>=21) cerrarMano(s);
      break;
    case "manoFinal":siguiente(s,now); break;
    case "mentir":
      if (s.anuncio && (s.anuncio.cantidad===s.names.length || a===6)) animar(s,now);
      else {s.cara=a+1; s.phase="cantidad";}
      break;
    case "cantidad":
      if (a!==s.names.length) {
        s.anuncio={autor:s.i,cara:s.cara,cantidad:a+1};
        s.i=rotar(s);
      }
      s.phase="mentir"; break;
    case "caja":if (a) s.phase="fin"; else otraMesa(s);
  }
}
function ausencia(s,host,now) {
  switch(s.phase) {
    case "fichas": case "color":
      s.apuestas[s.i]=0;
      siguiente(s,now);
      break;
    case "veintiuno": cerrarMano(s); siguiente(s,now); break;
    case "manoFinal": siguiente(s,now); break;
    case "mentir": case "cantidad":
      s.i=rotar(s);
      if (s.i===s.anuncio?.autor || (!s.anuncio && s.i===s.primero)) {
        s.resultado="Duelo sin rival";
        s.duelo="Se conservan las fichas.";
        delete s.dados;
        cobrar(s);
      } else s.phase="mentir";
      break;
    default: s.i=host;
  }
}
export default {vista,actuar,tiempo,ausencia,ofrecidas:()=>[]};
