import { resumenNoche } from "./noche.js?v=18.9.0";
import { podioVivo } from "./podio.js?v=18.9.0";
import { compartir } from "./resumen.js?v=18.9.0";
import { barraSocial } from "./social.js?v=18.9.0";
import { gestoCartas } from "./figuras.js?v=18.9.0";
import { retrato } from "./marcador.js?v=18.9.0";
import { el } from "./dom.js?v=18.9.0";
import { desdeSala } from "./characters.js?v=18.9.0";
import { ir } from "./navigation.js?v=18.9.0";
import { olvidarSala } from "./state.js?v=18.9.0";
import * as S from "./rooms.js?v=18.9.0";
import { conectarCards, reiniciarCards } from "./cards-online.js?v=18.9.0";
import { crearPantallaActiva } from "./wake-lock.js?v=18.9.0";
const node = (tag, cls, ...kids) => el(tag, { class: cls }, ...kids);
import { sonidoCartas } from "./cards-protocol.js?v=18.9.0";
import { resultadoShot } from "./shot.js?v=18.9.0";
import { cargarEventos, eventoCartas } from "./dinamica.js?v=18.9.0";
import { cartelEvento } from "./insignias.js?v=18.9.0";
import { colores, jugable, GAME, finalCards, ataques } from "../games/fiesta-cards.js?v=18.9.0";

function carta(c, jugar) {
  const simbolo = {giro:"↻", bloqueo:"⊘"}[c.valor] || c.valor;
  const marca = ["♥","◆","✹","✦"][c.color];
  const b = node(jugar ? "button" : "div", "fc-card fc-" + c.color,
    node("small","",marca), node("b","",simbolo), node("small","",colores[c.color]));
  b.ariaLabel = c.valor + " · " + colores[c.color];
  if (jugar) b.onclick = () => jugar(c.id);
  return b;
}

export function pintarCards(app, { codigo }, ctx) {
  const root = node("section","fiesta");
  const stage = node("div","fc-stage"), msg = node("small","aviso");
  msg.setAttribute("role","status");
  const wake = crearPantallaActiva();
  const btn = (label, fn, cls = "") => {
    const b = el("button", {class:"fpaccion " + cls,type:"button"}, label);
    b.onclick = fn;
    return b;
  };
  const salir = btn("←", async () => {
    if (!confirm("¿Salir de la partida?")) return;
    try {
      await S.salirDeSala(codigo);
      if (ctx.vigente()) ir("menu");
    } catch { error(); }
  });
  salir.ariaLabel = "Salir de la partida";
  const icono = () => window.fiestaSound?.enabled() ? "🔊" : "🔇";
  const audio = btn(icono(), () => {
    window.fiestaSound?.toggle();
    audio.textContent = icono();
  });
  audio.ariaLabel = "Alternar sonido";
  const social = barraSocial({juego:GAME, contexto:ctx, canal:S.canalReacciones(codigo)});
  const clock = node("b","fc-clock");
  root.append(node("header","cab",salir,node("strong","","Fiesta Cards"),clock,audio),
    stage,msg,social.barra);
  app.append(root);
  let view, sent = false;
  function error() {
    sent = false;
    msg.textContent = "No llegó la jugada. Comprueba tu conexión.";
  }
  function enviar(p, type, data) {
    if (sent || view.p !== p) return;
    sent = true;
    msg.textContent = "Enviando…";
    transport.send(p,type,data).catch(() => { if (view?.p === p) error(); });
  }
  function tick(){
    if (!view || clock.hidden) return;
    const segundos = Math.max(0, Math.ceil((view.p.deadline - view.now())/1000));
    const texto = segundos + " s";
    if (clock.textContent !== texto) clock.textContent = texto;
    clock.classList.toggle("urgente", segundos <= 5);
  }
  function pintar(v) {
    if (!ctx.vigente()) return;
    const {p,room,me,cards} = v;
    const volver = () => reiniciarCards(codigo).catch(error);
    if (!p.top || me < 0) {
      stage.replaceChildren(node("p","","Esta partida es de otra versión o ya había empezado."),
        room.esAnfitrion ? btn("Volver a la sala",volver) : node("p","","Espera al anfitrión."));
      return;
    }
    const fin = p.phase !== "play";
    if (view?.p.match === p.match && view.p.seq === p.seq &&
        view.room.esAnfitrion === room.esAnfitrion) return;
    const anterior=view?.p;
    const sonido=sonidoCartas(anterior,p,me);
    if (sonido) window.fiestaSound?.play(sonido);
    view = v;
    sent = false;
    msg.textContent = "";
    clock.hidden = fin;
    wake.actualizar(room.esAnfitrion && !fin);
    social.actualizar(fin ? [] : [{id:String(me),name:p.people[me].name}],codigo+p.match+me);
    if (p.phase === "cancel") {
      stage.replaceChildren(node("h2","","Queda una sola persona"),btn("Volver a la sala",volver,"principal"));
      return;
    }
    if (fin) {
      const j = p.people[p.winner];
      const titulo = "¡Ganó " + j.name + "!";
      stage.replaceChildren(node("h1","",titulo),
        podioVivo([{name:j.name,personaje:desdeSala(j.character)}]),
        node("p","","Última carta"),carta(p.top),
        resumenNoche({sala:codigo+"/"+room.meta.created,id:p.match,juego:GAME,
          grupo:p.people.map((j,i)=>({nombre:j.name,personaje:desdeSala(j.character),gano:i===p.winner}))}),
        compartir("Fiesta Cards",titulo),
        room.esAnfitrion ? btn("Volver a la sala",volver,"principal") : node("p","","Esperando al anfitrión…"));
      const ultima = stage.querySelector(".fc-card");
      cargarEventos().then(catalogo=>{
        if (!ctx.vigente() || !ultima.isConnected) return;
        const id = eventoCartas(p,ataques,catalogo);
        if (id) ultima.after(cartelEvento(id,catalogo[id],room.meta.intensity));
      });
      const evento = finalCards(p,me,room.meta.intensity);
      if (evento) {
        const panel = node("section","fc-final",
          node("strong","","Dado de la derrota"),
          node("p","","De 1 a 3 shots. "+evento.aviso));
        panel.append(btn("Lanzar el dado",()=>{
          window.fiestaSound?.play("dado");
          panel.replaceWith(resultadoShot(evento.numero,0,true,evento));
        },"principal"),btn("Pasar",()=>panel.remove()));
        stage.querySelector(".podio-vivo").after(panel);
      }
      return;
    }
    tick();
    const turno = p.turn === me;
    const asientos = node("div","asientos");
    p.people.forEach((j,i) => {
      const gesto = gestoCartas(anterior,p,i);
      const puesto = node("div", i === p.turn ? "activo" : "",
        retrato(desdeSala(j.character),j.name,gesto,"fc-avatar"),
        node("span","",i === me ? "Tú" : j.name),node("b","",String(p.counts[i])));
      puesto.ariaLabel = j.name + " · " + p.counts[i] + " cartas";
      asientos.append(puesto);
    });
    const puede = cards.some(c => jugable(p,c));
    const accion = p.debt ? "Robar " + p.debt : "Robar";
    const robar = btn(accion, () => enviar(p,"draw"),"mazofp");
    robar.disabled = !turno || (!p.debt && puede);
    const indicacion = !turno ? "Juega " + p.people[p.turn].name :
      p.debt ? "Suma otro + o roba " + p.debt :
      puede ? "Tu turno · Toca una carta" : "Tu turno · Roba hasta poder jugar";
    const estado = node("strong","fc-estado",indicacion);
    estado.setAttribute("role","status");
    const sentido = p.direction === 1 ? "↻" : "↺";
    const mesa = node("div","fc-tapete",node("small","",sentido+"  "+(p.debt ? "Robo acumulado +" + p.debt : p.message)),
      robar,carta(p.top));
    const mano = node("div","fc-mano");
    for (const c of cards) {
      const b = carta(c, id => enviar(p,"play",id));
      b.disabled = !turno || !jugable(p,c);
      mano.append(b);
    }
    stage.replaceChildren(asientos, mesa, estado,
      node("small","fc-info",p.debt ? p.message :
        p.top.valor === "giro" ? "Giro · cambia el sentido" :
        p.top.valor === "bloqueo" ? "Bloqueo · salta a una persona" : "Combina color, número o símbolo"),
      node("strong","fc-titulo","Tu mano · "+cards.length),mano);
    if (turno) mano.querySelector(":enabled")?.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  const transport = conectarCards(codigo, {
    alCambiar:pintar,
    alSalir: (motivo) => {
      if (!ctx.vigente()) return;
      if (motivo === "lobby") ir("lobby", { codigo }, { reemplazar: true });
      else {
        olvidarSala();
        S.detenerPresencia();
        ir("menu");
      }
    },
    alError:error
  });
  const timer = setInterval(tick, 500);
  ctx.alSalir(() => {
    clearInterval(timer);
    wake.cerrar();
    transport.close();
  });
}
