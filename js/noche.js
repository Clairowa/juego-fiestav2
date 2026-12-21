// Solo totales públicos. Nunca se persisten cartas, roles, trazos o respuestas.
import { el } from "./dom.js?v=19.8.1";
import { retrato } from "./marcador.js?v=19.8.1";
import { insignia } from "./insignias.js?v=19.8.1";
import { claveNoche, leerNoche, guardarNoche, listaDeLaNoche, nocheLocal, compartir } from "./resumen.js?v=19.8.1";
import { ranking } from "./game-engine.js?v=19.8.1";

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

// El grupo completo identifica la noche. Solo participan en las cifras quienes
// jugaron alguna vez. Una pausa y una mezcla conservan los totales por nombre.
export function acumular(previo, {sala="",id,juego,grupo,lista=grupo,unanimes=0,empates=0}) {
  const clave=claveNoche(sala, sala ? grupo : lista);
  const anterior=previo?.clave===clave ? previo : null;
  const partida=juego+"/"+id;
  if (previo?.cerrada===partida) return previo;
  if (anterior?.ultima===partida) return anterior;
  const presentes=new Map(grupo.map(j=>[j.nombre,j]));
  const anteriores=new Map(anterior?.nombres.map((nombre,i)=>[nombre,anterior.cifras[i]]));
  const nombres=[...new Set([...anteriores.keys(),...presentes.keys()])].sort();
  const cifras=nombres.map(nombre=>{
    const p=presentes.get(nombre);
    const anteriorJugador=anteriores.get(nombre);
    // En los resúmenes anteriores a 19.6 todos participaron en cada partida.
    const jugadas=anteriorJugador ? anteriorJugador.partidas ?? anterior.partidas : 0;
    const total={...vacio(),...anteriorJugador,partidas:jugadas};
    if(!p) return total;
    total.partidas++;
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

const finalesLocales = new WeakSet();

export function resumenNoche(datos) {
  const { sala, grupo, finalLocal } = datos;
  const anterior=leerNoche(sala);
  const registrados=sala ? grupo : listaDeLaNoche();
  const lista=registrados.length ? registrados : grupo;
  // Atrás puede recuperar un final anterior incluso después de editar el grupo.
  if (finalLocal && finalesLocales.has(finalLocal) &&
      (anterior?.ultima!==datos.juego+"/"+datos.id || anterior.clave!==claveNoche("",lista))) {
    return el("small",{},anterior?.cerrada ? "Noche cerrada" : "Partida ya contabilizada");
  }
  const n=acumular(anterior,{...datos,lista});
  if (n.cerrada) return el("small",{},"Noche cerrada");
  if (finalLocal) finalesLocales.add(finalLocal);
  if (n!==anterior) guardarNoche(sala,n);
  const panel=el("details",{class:"noche"},
    el("summary",{},el("span",{},"★ Resumen de la noche"),el("small",{},cantidad(n))));
  panel.ontoggle=()=>{
    if (!panel.open || panel.children.length>1) return;
    contenido(panel,n,lista,sala,()=>panel.replaceWith(el("small",{},"Noche cerrada")));
  };
  return panel;
}

const plural=(n,singular,multiple)=>n+" "+(n===1 ? singular : multiple);
const partidas=n=>plural(n,"partida","partidas");
const cantidad=n=>partidas(n.partidas)+" · "+plural(n.juegos.length,"juego","juegos");

// Abrir la pantalla desde el catálogo es una consulta. No registra otro final.
export function pintarNocheLocal(app,{volver}) {
  const n=nocheLocal();
  const atras=el("button",{type:"button",class:"volver"},"← Volver");
  atras.onclick=volver;
  const caja=el("section",{class:"tarjeta ancho resumen-local"},atras);
  app.append(caja);
  if (!n) {
    caja.append(el("h1",{},"No hay una noche en curso"),el("p",{},"Terminen una partida para ver el resumen del grupo."));
    return;
  }
  const panel=el("section",{class:"noche"},
    el("header",{},el("h1",{},"Resumen de la noche"),el("strong",{},cantidad(n))));
  contenido(panel,n,listaDeLaNoche(),"",volver);
  caja.append(panel);
}

function contenido(panel,n,lista,sala,alCerrar) {
  const premios=premiosNoche(n);
  const tarjetas=el("div",{class:"noche-premios"});
  const filas=[];
  for (const {titulo,nombres,detalle} of premios) {
    const quienes=nombres.join(" · ");
    tarjetas.append(el("section",{},insignia(titulo),
      el("div",{},el("strong",{},titulo),el("b",{},quienes),el("small",{},detalle))));
    const rotulo=quienes.length>24 && nombres.length>1 ? nombres.length+" en empate" : quienes;
    filas.push(titulo+" · "+(quienes==="Todo el grupo" ? detalle : rotulo));
  }
  if (!filas.length) {
    filas.push(n.nombres.length+" participantes","¡Que siga la fiesta!");
    tarjetas.append(el("strong",{},"¡La noche sigue abierta!"));
  }
  const imagen=compartir("Resumen de la noche",cantidad(n),filas);
  imagen.textContent="Compartir la noche";

  const grupo=el("div",{class:"noche-grupo"});
  const conVictorias=n.cifras.some(c=>c.victorias);
  n.nombres.forEach((nombre,i)=>{
    const j=lista.find(x=>x.nombre===nombre);
    const {victorias,partidas:jugadas=n.partidas}=n.cifras[i];
    const ficha=el("div",{},retrato(j?.personaje,nombre,victorias?"win":"laugh"),el("b",{},nombre),
      el("small",{},partidas(jugadas)));
    if (conVictorias) ficha.append(el("strong",{},plural(victorias,"victoria","victorias")));
    grupo.append(ficha);
  });
  const borrar=el("button",{type:"button",class:"btn sec"},"Cerrar la noche");
  borrar.onclick=()=>{
    if(!confirm("¿Borrar el resumen de esta noche en esta pestaña?")) return;
    guardarNoche(sala,{cerrada:n.ultima});
    alCerrar();
  };
  panel.append(tarjetas,imagen,el("h2",{},"Quiénes jugaron"),grupo,el("p",{},
    "Solo en esta pestaña. "+(sala ? "Cada dispositivo cuenta los finales que recibió." : "Cada persona suma solo las partidas en las que jugó.")+
    " La imagen incluye hasta tres premios."),borrar);
}
