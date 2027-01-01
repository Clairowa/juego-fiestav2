import { azar } from "../js/mesa.js?v=20.3.0";
import { barajar } from "../js/content-manager.js?v=20.3.0";

export const mesas=["Ruleta","Blackjack","Dados mentirosos","Tragamonedas","Todo o nada"];
const fichas=[50,100,200];
const frutas=["★","♥","7","♦","♣"];
const palos=["♠","♥","♣","♦"];
const rangos=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const sectores=["Rojo","Negro","Cero"];
const retornos=[2,2,36];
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
const progreso = s=>((s.i-s.primero+s.names.length)%s.names.length+1)+" de "+s.names.length;
const cuentaDados = (n,cara)=>n+(n===1?" dado":" dados")+" con el "+cara;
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
  s.resultado=(ganancia>0?"¡Gana "+s.names[s.i]+"!":ganancia?"Gana la banca":"Empate");
  s.motivo=valor(s.mano)>21 ? "La mano supera 21." : valor(s.banca)>21 ? "La banca se pasó de 21." :
    !ganancia?"Se devuelve la apuesta.":"Gana la mano más cercana a 21.";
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
    s.numero=n;
    s.resultado=n+" · "+sectores[ganador];
    s.jugadas.forEach((sector,i)=>{
      if (!s.apuestas[i]) return;
      cambio(s,i,s.apuestas[i]*(sector!==ganador?-1:retornos[ganador]-1));
      s.filas[i]=sectores[sector]+" × "+s.apuestas[i];
    });
  } else if (s.mesa===2) {
    const {cantidad,cara,autor}=s.anuncio;
    const reales=s.dados.filter(n=>n===cara).length;
    const gana=reales>=cantidad?autor:s.i;
    cambio(s,gana,50);
    cambio(s,gana===autor?s.i:autor,-50);
    s.resultado=s.names[gana]+" gana el duelo";
    s.duelo=s.names[autor]+" dijo que había al menos "+cuentaDados(cantidad,cara)+". "+s.names[s.i]+" dudó. Había "+reales+".";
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
const apuesta = s=>s.anuncio ? s.names[s.anuncio.autor]+" dice que hay al menos "+cuentaDados(s.anuncio.cantidad,s.anuncio.cara)+"." :
  "Cada persona tiene un dado secreto. Hay "+s.names.length+" dados en total.";
function vista(s) {
  const escena={tipo:"casino", sello:sello(s), mesa:s.mesa};
  const turno=()=>({...escena,saldo:s.saldos[s.i],paso:progreso(s)});
  const mano=s.phase==="manoFinal";
  switch(s.phase) {
    case "inicio":return {title:"Fiesta Casino",note:"Cada persona empieza con 1 000 fichas ficticias. Gana el mayor saldo.",buttons:["Campeonato","Mesa libre"]};
    case "libre":return {title:"Mesa libre",note:"La persona a cargo elige el próximo juego. Conservan sus fichas.",buttons:mesas};
    case "fichas":
      if (s.mesa===4) return {title:"¿Arriesgas todo?",note:"Si aciertas, duplicas tu saldo. Si fallas, quedas en cero. Puedes conservarlo.",
        escena:turno(),buttons:["Sol","Luna","Conservar mis fichas"]};
      return {title:"¿Cuánto apuestas?", escena:turno(),
        note:["Elige un monto y luego rojo, negro o cero. Una sola tirada para todos.",
          "Supera a la banca sin pasarte de 21. La banca pide hasta 17.", "",
          "Dos símbolos iguales devuelven el doble y tres, diez veces. Si salen distintos, pierdes lo apostado."][s.mesa],
        buttons:limites(s).map(n=>n+" fichas")};
    case "color":return {title:"¿Dónde van tus "+s.apuestas[s.i]+" fichas?",escena:{...escena,monto:s.apuestas[s.i],pagos:retornos.map(x=>x*s.apuestas[s.i])},
      note:"Elige dónde caerá la bola. Si aciertas, recibes el monto indicado.",buttons:[...sectores,"Cambiar monto"]};
    case "veintiuno":case "manoFinal":
      return {title:mano?s.resultado:s.names[s.i]+" tiene "+valor(s.mano),
        note:mano?s.motivo+" "+s.names[s.i]+" · "+firmado(s.delta[s.i])+" fichas.":
          "Pedir suma otra carta. Si te plantas, juega la banca. No pases de 21.",
        escena:{...escena,monto:s.apuestas[s.i],cartas:[mano?s.banca:[s.banca[0],"?"],s.mano],
          rotulos:["Banca"+(mano?" · "+valor(s.banca):""),s.names[s.i]+" · "+valor(s.mano)]},
        buttons:mano?[rotar(s)===s.primero?"Ver saldos":"Repartir a "+s.names[rotar(s)]]:["Pedir carta","Plantarse"]};
    case "mentir":case "cantidad": {
      const cuenta=s.phase==="cantidad";
      const max=s.anuncio?.cantidad===s.names.length;
      return {privado:true, title:cuenta?"¿Cuántos muestran el "+s.cara+"?":max?"¡A comprobarlo!":"Elige un número",tituloPublico:"Dados mentirosos",
        publico:apuesta(s)+" Gana 50 fichas quien tenga razón.",
        escena:{...escena,dado:s.dados[s.i],declaracion:apuesta(s)},
        note:cuenta?"Cuenta también los dados ajenos. Puedes mentir.":max?"Ya no se puede subir la cantidad. Destapa los dados para comprobarlo.":
          s.anuncio?"Sube la cantidad eligiendo cualquier número o acusa de mentira. Se juegan 50 fichas.":
          "Puedes mentir. Elige una cara y luego di cuántos dados de la mesa crees que la muestran.",
        buttons:cuenta ? [...Array.from({length:s.names.length},(_,i)=>i<(s.anuncio?.cantidad||0)?null:cuentaDados(i+1,s.cara)),"Volver"]
          : [...(max?[]:Array.from({length:6},(_,i)=>"Cara "+(i+1))), ...(s.anuncio?["¡Mentira!"]:[])]};
    }
    case "suerte":return {title:["¡Gira la rueda!","","¡A mostrar los dados!","Giran los rodillos","¿Sol o luna?"][s.mesa],
      escena:{...escena,giro:true},buttons:[]};
    case "caja":return {title:s.resultado,escena:{...escena,balances:resumen(s),numero:s.mesa===0?s.numero:undefined,detalle:s.mesa===2?s.duelo:s.resultado},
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
