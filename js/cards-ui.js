import { resumenNoche } from "./noche.js?v=20.4.0";
import { podioVivo } from "./podio.js?v=20.4.0";
import { recuerdos } from "./resumen.js?v=20.4.0";
import { barraSocial } from "./social.js?v=20.4.0";
import { gestoCartas } from "./figuras.js?v=20.4.0";
import { retrato } from "./marcador.js?v=20.4.0";
import { el } from "./dom.js?v=20.4.0";
import { desdeSala } from "./characters.js?v=20.4.0";
import { ir } from "./navigation.js?v=20.4.0";
import { olvidarSala } from "./state.js?v=20.4.0";
import * as S from "./rooms.js?v=20.4.0";
import { conectarCards, reiniciarCards } from "./cards-online.js?v=20.4.0";
import { crearPantallaActiva } from "./wake-lock.js?v=20.4.0";
const node = (tag, cls, ...kids) => el(tag, { class: cls }, ...kids);
import { alarma } from "./ciclo.js?v=20.4.0";
import { sonidoCartas, guiaMano, jugadaVisible } from "./cards-protocol.js?v=20.4.0";
import { resultadoShot } from "./shot.js?v=20.4.0";
import { cargarEventos, eventoCartas } from "./dinamica.js?v=20.4.0";
import { cartelEvento } from "./insignias.js?v=20.4.0";
import { colores, GAME, finalCards, ataques } from "../games/fiesta-cards.js?v=20.4.0";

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
  const reloj = alarma(() => view.now());
  function tick(){
    if (!view || clock.hidden) return;
    const segundos = Math.max(0, Math.ceil((view.p.deadline - view.now())/1000));
    const texto = segundos + " s";
    if (segundos && segundos<=3 && view.p.turn===view.me && clock.textContent!==texto)
      window.fiestaSound?.play("reloj");
    if (clock.textContent !== texto) clock.textContent = texto;
    clock.classList.toggle("urgente", segundos <= 5);
    if (segundos) reloj.hasta(view.p.deadline - (segundos-1)*1000,tick);
  }
  const asientos = node("div","asientos");
  const mensaje = node("small","");
  mensaje.setAttribute("aria-live","polite");
  const robar = btn("Robar", () => enviar(view.p,"draw"),"mazofp");
  const mesa = node("div","fc-tapete",mensaje,robar);
  const estado = node("strong","fc-estado");
  estado.setAttribute("role","status");
  const ayuda = node("small","fc-info"), titulo = node("strong","");
  const mano = node("div","fc-mano");
  const filtro = btn("", () => filtrar(!mano.classList.contains("solo-validas")),"fc-filtro");
  const cabecera = node("div","fc-titulo",titulo,filtro);
  function filtrar(activo) {
    mano.classList.toggle("solo-validas",activo);
    filtro.setAttribute("aria-pressed",String(activo));
    filtro.textContent = activo ? "Ver todas" : "Jugables · " + mano.querySelectorAll(":enabled").length;
  }
  function pintar(v) {
    if (!ctx.vigente()) return;
    const {p,room,me,cards} = v;
    window.fiestaSound?.esperar?.(p.top && me >= 0 && p.phase === "play" && p.turn !== me);
    const volver = () => reiniciarCards(codigo).catch(error);
    if (!p.top || me < 0) {
      reloj.parar();
      social.ocultar(true);
      stage.replaceChildren(node("p","","Esta partida es de otra versión o ya había empezado."),
        room.esAnfitrion ? btn("Volver a la sala",volver) : node("p","","Espera al anfitrión."));
      return;
    }
    const fin = p.phase !== "play";
    if (view?.p.match === p.match && view.p.seq === p.seq &&
        view.room.esAnfitrion === room.esAnfitrion) return;
    const anterior=view?.p;
    const sonido=sonidoCartas(anterior,p,me);
    const seguida = anterior?.match === p.match && anterior.seq + 1 === p.seq &&
      anterior.people.length === p.people.length && !document.hidden;
    if (sonido) window.fiestaSound?.play(sonido);
    view = v;
    sent = false;
    msg.textContent = "";
    reloj.parar();
    clock.hidden = fin;
    wake.actualizar(room.esAnfitrion && !fin);
    social.ocultar(fin);
    if (p.phase === "cancel") {
      stage.replaceChildren(node("h2","","Queda una sola persona"),btn("Volver a la sala",volver,"principal"));
      return;
    }
    if (fin) {
      const j = p.people[p.winner];
      const titulo = "¡Ganó " + j.name + "!";
      // Solo escapa quien terminó en solitario con la mano más grande.
      const maximo=Math.max(...p.counts), indice=p.counts.indexOf(maximo);
      const ultimo=indice!==p.winner && indice===p.counts.lastIndexOf(maximo)?p.people[indice]:null;
      stage.replaceChildren(node("h1","",titulo),
        podioVivo([{name:j.name,personaje:desdeSala(j.character)}],ultimo?{name:ultimo.name,personaje:desdeSala(ultimo.character)}:null),
        node("p","","Última carta"),carta(p.top),
        resumenNoche({sala:codigo+"/"+room.meta.created,id:p.match,juego:GAME,
          grupo:p.people.map((j,i)=>({nombre:j.name,personaje:desdeSala(j.character),gano:i===p.winner}))}),
        recuerdos("Fiesta Cards",titulo,[],p.people.map(j=>({name:j.name,personaje:desdeSala(j.character)}))),
        room.esAnfitrion ? btn("Volver a la sala",volver,"principal") : node("p","","Esperando al anfitrión…"));
      const ultima = stage.querySelector(".fc-card");
      if (seguida) ultima.classList.add("fc-cierre");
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
    const nueva = !asientos.isConnected || anterior?.match !== p.match;
    if (nueva) {
      stage.replaceChildren(asientos,mesa,estado,ayuda,cabecera,mano);
      mano.replaceChildren();
      asientos.replaceChildren();
    }
    // Mantener los puestos y la mano para conservar el foco y el desplazamiento.
    p.people.forEach((j,i) => {
      const gesto = gestoCartas(anterior,p,i);
      let puesto = asientos.children[i];
      if (!puesto) {
        puesto = node("div","",node("span",""),node("span",""),node("b",""));
        asientos.append(puesto);
      }
      if (anterior?.people[i]?.uid !== j.uid || (puesto.firstChild.dataset.animo || "") !== gesto || nueva)
        puesto.firstChild.replaceWith(retrato(desdeSala(j.character),j.name,gesto,"fc-avatar"));
      puesto.children[1].textContent = i === me ? "Tú" : j.name;
      puesto.classList.remove("fc-recibe");
      puesto.classList.toggle("activo",i===p.turn);
      puesto.classList.toggle("ultima",p.counts[i]===1);
      if (seguida && p.counts[i] > anterior.counts[i])
        puesto.lastChild.replaceWith(node("b","fc-robo",String(p.counts[i])));
      else if (nueva || puesto.lastChild.textContent !== String(p.counts[i]))
        puesto.lastChild.textContent = String(p.counts[i]);
      puesto.ariaLabel = j.name + " · " + p.counts[i] + (p.counts[i]===1 ? " carta" : " cartas");
    });
    while (asientos.childElementCount > p.people.length) asientos.lastChild.remove();
    const { turno, opciones, puedeRobar, accion, pista } = guiaMano(p,me,cards);
    robar.textContent = p.debt ? "Robar " + p.debt : "Robar";
    robar.disabled = !puedeRobar;
    estado.textContent = accion;
    estado.classList.toggle("mi-turno",turno);
    ayuda.textContent = pista;
    mensaje.textContent = (p.direction===1 ? "↻  " : "↺  ") +
      (p.debt ? "Robo acumulado +" + p.debt : p.message);
    const jugada=seguida && jugadaVisible(anterior,p);
    mesa.querySelector(".fc-impacto")?.remove();
    if (jugada) {
      const {indice,marca,tipo,texto}=jugada;
      // Al explicar la jugada, conserva también los avisos del motor.
      mensaje.textContent=texto+(p.message.match(/( · (?:mazo|tiempo) agotado)+$/)?.[0] || "");
      const impacto=node("b","fc-impacto",marca);
      impacto.dataset.tipo=tipo;
      impacto.setAttribute("aria-hidden","true");
      impacto.onanimationend=impacto.onanimationcancel=()=>impacto.remove();
      mesa.append(impacto);
      asientos.children[indice].classList.add("fc-recibe");
    }
    if (nueva || anterior.top.id !== p.top.id) {
      mesa.querySelector(".fc-card")?.remove();
      const descarte = carta(p.top);
      if (seguida && sonido) {
        descarte.dataset.jugada = sonido;
        if (sonido === "giro") descarte.style.setProperty("--sentido",p.direction);
      }
      mesa.append(descarte);
    }
    const viejas = new Map(Array.from(mano.children,b => [Number(b.dataset.carta),b]));
    for (const [i,c] of cards.entries()) {
      // Un ataque reciclado puede volver como número con el mismo ID.
      let b = viejas.get(c.id);
      if (b && b.dataset.valor !== c.valor) {
        b.remove();
        b = null;
      }
      if (!b) {
        b = carta(c,id => enviar(view.p,"play",id));
        b.dataset.carta = c.id;
        b.dataset.valor = c.valor;
      }
      b.disabled = !opciones.has(c.id);
      if (mano.children[i] !== b) mano.insertBefore(b,mano.children[i] || null);
      viejas.delete(c.id);
    }
    for (const b of viejas.values()) b.remove();
    titulo.textContent = "Tu mano · "+cards.length;
    filtro.hidden = !opciones.size || opciones.size === cards.length || cards.length <= 5;
    filtrar(false);
    if (turno && opciones.size) {
      const b = mano.querySelector(":enabled");
      const x = b.getBoundingClientRect(), zona = mano.getBoundingClientRect();
      if (x.left < zona.left || x.right > zona.right)
        mano.scrollLeft += x.left - zona.left - (zona.width - x.width)/2;
    }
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
  ctx.alSalir(() => {
    reloj.parar();
    wake.cerrar();
    transport.close();
  });
}
