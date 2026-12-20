// Solo totales públicos. Nunca se persisten cartas, roles, trazos o respuestas.
import { el } from "./dom.js?v=18.9.0";
import { retrato } from "./marcador.js?v=18.9.0";
import { compartir } from "./resumen.js?v=18.9.0";
import { ranking } from "./game-engine.js?v=18.9.0";

const memoria = new Map();
const vacio = () => ({ victorias:0, votos:0, retos:0, bombas:0, cartas:0 });
const categorias = [
  ["victorias","La corona de la noche","victoria","victorias"],
  ["votos","El más funado","voto","votos"],
  ["retos","Sin miedo al ridículo","reto elegido","retos elegidos"],
  ["bombas","Sobrevivió de milagro","bomba ganada","bombas ganadas"],
  ["cartas","As de la mesa","partida de cartas","partidas de cartas"]
];

export function cifrasClasicas(juego,f) {
  const grupo=f.jugadores.map(j=>({nombre:j.name,personaje:j.personaje}));
  if (juego.id==="quien-es-mas-probable") {
    const {lista}=ranking(juego,f.historial,f.jugadores);
    grupo.forEach((p,i)=>p.votos=lista.find(x=>x.id===f.jugadores[i].id)?.votos || 0);
  }
  if (juego.id==="verdad-o-reto") {
    grupo.forEach((p,i)=>p.retos=f.historial.filter(h=>h.item?.type==="dare" &&
      (h.turno ?? Object.keys(h.respuestas)[0])===f.jugadores[i].id).length);
  }
  let unanimes=0, empates=0;
  if (["confesion","eleccion"].includes(juego.tipoRespuesta)) {
    for (const h of f.historial) {
      const r=juego.resumir(h.respuestas,f.jugadores);
      if (r.mayoria==="empate") empates++;
      if (!r.sinRespuesta && r.total>=2 &&
          (juego.tipoRespuesta==="confesion" ? !r.si || !r.no : !r.a || !r.b)) unanimes++;
    }
  }
  return {grupo,unanimes,empates};
}

export function acumular(previo, {sala="",id,juego,grupo,unanimes=0,empates=0}) {
  const nombres=grupo.map(p=>p.nombre).sort();
  const clave=JSON.stringify([sala,nombres]);
  const anterior=previo?.clave===clave ? previo : null;
  // Un mismo final puede pintarse varias veces al volver a conectar.
  const partida=juego+"/"+id;
  if (previo?.cerrada===partida) return previo;
  if (anterior?.ultima===partida) return anterior;
  const cifras=nombres.map((nombre,i)=>{
    const p=grupo.find(j=>j.nombre===nombre);
    const total={...vacio(),...anterior?.cifras[i]};
    if(p.gano) {
      total.victorias++;
      if(juego==="bomba-de-palabras") total.bombas++;
      if(juego==="fiesta-cards") total.cartas++;
    }
    total.votos+=p.votos || 0;
    total.retos+=p.retos || 0;
    return total;
  });
  return {clave,ultima:partida,nombres,cifras,partidas:(anterior?.partidas || 0)+1,
    unanimes:(anterior?.unanimes || 0)+unanimes, empates:(anterior?.empates || 0)+empates,
    juegos:[...new Set([...(anterior?.juegos || []),juego])]};
}

export function premiosNoche(n) {
  const premios=[];
  for (const [campo,titulo,uno,varios] of categorias) {
    const max=Math.max(...n.cifras.map(c=>c[campo]));
    if(!max) continue;
    const nombres=n.nombres.filter((_,i)=>n.cifras[i][campo]===max);
    if(campo==="victorias" && nombres.length===n.nombres.length) continue;
    if((campo==="bombas" || campo==="cartas") && max<2) continue;
    premios.push({titulo,nombres,detalle:max+" "+(max===1?uno:varios)});
  }
  if(n.unanimes) premios.push({titulo:"Una sola mente",nombres:["Todo el grupo"],
    detalle:n.unanimes+(n.unanimes===1?" ronda unánime":" rondas unánimes")});
  if(n.empates) premios.push({titulo:"País dividido",nombres:["Todo el grupo"],
    detalle:n.empates+(n.empates===1?" empate en A o B":" empates en A o B")});
  return premios;
}

function leer(k) {
  if(memoria.has(k)) return memoria.get(k);
  try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; }
}
function guardar(k,n) {
  memoria.set(k,n);
  try { sessionStorage.setItem(k,JSON.stringify(n)); } catch {}
}

export function resumenNoche(datos) {
  const k=datos.sala?"fp-noche-sala":"fp-noche-local";
  let n;
  try { n=acumular(leer(k),datos); } catch { n=acumular(null,datos); }
  if(n.cerrada) return el("small",{},"Noche cerrada");
  guardar(k,n);
  const panel=el("details",{class:"noche"});
  const cantidad=n.partidas+(n.partidas===1?" partida":" partidas")+" · "+n.juegos.length+
    (n.juegos.length===1?" juego":" juegos");
  panel.append(el("summary",{},el("span",{},"★ Resumen de la noche"),el("small",{},cantidad)));
  panel.ontoggle=()=>{
    if(!panel.open || panel.children.length>1) return;
    const premios=premiosNoche(n);
    const lista=el("div",{class:"noche-premios"});
    const filas=[];
    for(const {titulo,nombres,detalle} of premios){
      const quienes=nombres.join(" · ");
      lista.append(el("section",{},el("strong",{},titulo),el("b",{},quienes),el("small",{},detalle)));
      const rotulo=quienes.length>24 && nombres.length>1 ? nombres.length+" en empate" : quienes;
      filas.push(titulo+" · "+(quienes==="Todo el grupo" ? detalle : rotulo));
    }
    const grupo=el("div",{class:"noche-grupo"});
    const conVictorias=n.cifras.some(c=>c.victorias);
    n.nombres.forEach((nombre,i)=>{
      const j=datos.grupo.find(x=>x.nombre===nombre);
      const v=n.cifras[i].victorias;
      const ficha=el("div",{},retrato(j.personaje,nombre,v?"win":"laugh"),el("b",{},nombre));
      if(conVictorias) ficha.append(el("small",{},v+(v===1?" victoria":" victorias")));
      grupo.append(ficha);
    });
    if(!filas.length) filas.push(n.nombres.length+" participantes","¡Que siga la fiesta!");
    if(!premios.length) lista.append(el("strong",{},"¡La noche sigue abierta!"));
    const imagen=compartir("Resumen de la noche",cantidad,filas);
    imagen.textContent="Compartir la noche";
    const borrar=el("button",{type:"button",class:"btn sec"},"Cerrar la noche");
    borrar.onclick=()=>{
      if(!confirm("¿Borrar el resumen de esta noche en esta pestaña? La partida actual seguirá visible.")) return;
      // Conserva solo la marca del último final para que una reconexión no lo vuelva a contar.
      guardar(k,{cerrada:n.ultima});
      panel.replaceWith(el("small",{},"Noche cerrada"));
    };
    panel.append(lista,grupo,el("p",{},"Solo en esta pestaña y con el mismo grupo. Los juegos sin ganador cuentan como partidas. La imagen incluye hasta tres premios."),imagen,borrar);
  };
  return panel;
}
